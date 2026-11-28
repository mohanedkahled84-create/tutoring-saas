import {z} from 'zod';
import {PasswordRecoveryError} from './passwordRecovery.js';
import {googleAuthRouter} from './google.js';
import {getServiceSupabaseClient} from '../../supabase.js';
import {trustedPortalOrigin} from '../../shared/utils/portalDestination.js';
import {checkedOtpResult,otpRpc,requestPhoneOtp,teacherOtpVerify,teacherOtpRequest,phoneOtpInfo,preparePhoneOtp,verifyPhoneOtp} from '../../shared/utils/phoneOtp.js';
import { Router, Request, Response } from "express";
import { getServices } from "../../composition.js";
import { authenticateUser, profileHasSecurityPin } from "../../shared/middleware/auth.js";
import { getScopedSupabaseClient } from "../../supabase.js";
import { authRateLimiter } from "../../shared/middleware/rateLimit.js";
import { AuthenticatedRequest } from "../../shared/types/index.js";
import { dispatchAdminAlertWebhook } from "../admin-ops/index.js";

export const authRouter = Router();
authRouter.use('/google',googleAuthRouter);

// POST /api/auth/login - Rate-limited, brute-force protected login
authRouter.post("/login", authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const rawIdentifier =
    typeof req.body.email === "string"
      ? req.body.email.trim()
      : typeof req.body.identifier === "string"
      ? req.body.identifier.trim()
      : typeof req.body.phone === "string"
      ? req.body.phone.trim()
      : "";
  const password = typeof req.body.password === "string" ? req.body.password.trim() : "";

  if (!rawIdentifier || !password) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Email or phone and password are required" } });
    return;
  }

  try {
    const authService = getServices(req as AuthenticatedRequest).auth;
    const result = await authService.login({ email: rawIdentifier, password });

    let hasSecurityPin = false;
    let dbUser: any = null;
    try {
      const client = getScopedSupabaseClient(result.token);
      const { data: uRec } = await client.rpc("get_user_profile", { p_user_id: result.user.id });

      if (uRec) {
        dbUser = uRec;
        hasSecurityPin = profileHasSecurityPin(uRec);
      }
    } catch (_) {}

    const resolvedRole = dbUser?.role;

    res.json({
      message: "Login successful",
      user: {
        ...result.user,
        ...(dbUser ? {
          name: dbUser.full_name || result.user.name,
          full_name: dbUser.full_name || result.user.full_name,
          phone: dbUser.phone || (result.user as any)?.phone,
          subject: dbUser.subject || (result.user as any)?.subject,
          role: resolvedRole,
          tenant_id: dbUser.tenant_id || (result.user as any)?.tenant_id,
        } : {}),
        role: resolvedRole,
        has_security_pin: hasSecurityPin,
      },
      token: result.token,
      refresh_token: result.refresh_token,
      expires_in: result.expires_in,
    });
  } catch (err: unknown) {
    if (err instanceof Error) {
      if ((err as Error & { code?: string }).code === "EMAIL_NOT_VERIFIED") {
        const unverifiedEmail = (err as Error & { email?: string }).email || rawIdentifier;
        try {
          const authService = getServices(req as AuthenticatedRequest).auth;
          const resendRes = await authService.resendVerification({ email: unverifiedEmail }).catch((resendErr) => {
            console.warn("[Auth Login] Automatic OTP resend on unverified login skipped/failed:", resendErr?.message);
            return undefined;
          });
          if (resendRes && resendRes.otp_code && resendRes.phone) {
            dispatchAdminAlertWebhook({
              event_type: "otp_verification",
              teacher_name: resendRes.full_name || "أستاذنا",
              teacher_email: unverifiedEmail,
              teacher_phone: resendRes.phone,
              otp_code: resendRes.otp_code,
              created_at: new Date().toISOString(),
            }).catch(() => {});
          }
        } catch (_) {}
        res.status(403).json({
          error: {
            code: "EMAIL_NOT_VERIFIED",
            message: "يرجى تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول. تم إرسال رمز التحقق إلى بريدك.",
            email: unverifiedEmail,
          },
        });
        return;
      }
      if ((err as Error & { code?: string }).code === "ACCOUNT_LOCKED") {
        res.status(429).json({ error: { code: "ACCOUNT_LOCKED", message: err.message } });
        return;
      }
      if (err.message === "INVALID_CREDENTIALS") {
        res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "البريد الإلكتروني أو رقم الهاتف أو كلمة المرور غير صحيحة" } });
        return;
      }
    }
    const message = err instanceof Error ? err.message : "Internal error";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// POST /api/auth/refresh - Refresh access token using refresh token
authRouter.post("/refresh", async (req: Request, res: Response): Promise<void> => {
  const { refresh_token } = req.body;

  if (!refresh_token) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "refresh_token is required" } });
    return;
  }

  try {
    const authService = getServices(req as AuthenticatedRequest).auth;
    const result = await authService.refresh(refresh_token);

    let hasSecurityPin = false;
    try {
      const client = getScopedSupabaseClient(result.token);
      const { data: uRec } = await client.rpc("get_user_profile", { p_user_id: result.user.id });

      if (uRec) {
        if (uRec.role) (result.user as any).role = uRec.role;
        if (uRec.tenant_id) (result.user as any).tenant_id = uRec.tenant_id;
        if (uRec.teacher_id) (result.user as any).teacher_id = uRec.teacher_id;
        if (uRec.assistant_id) (result.user as any).assistant_id = uRec.assistant_id;
        if (uRec.full_name) {
          result.user.name = uRec.full_name;
          result.user.full_name = uRec.full_name;
        }
        if (uRec.phone) (result.user as any).phone = uRec.phone;
        if (uRec.subject) (result.user as any).subject = uRec.subject;
        hasSecurityPin = profileHasSecurityPin(uRec);
        if (uRec.tenant_id) {
          const { data: tRec } = await client
            .from("tenants")
            .select("account_type")
            .eq("id", uRec.tenant_id)
            .maybeSingle();
          if (tRec?.account_type) {
            (result.user as any).account_type = tRec.account_type;
          }
        }
      }
    } catch (_) {}

    res.json({
      message: "Token refreshed successfully",
      user: {
        ...result.user,
        has_security_pin: hasSecurityPin,
      },
      token: result.token,
      refresh_token: result.refresh_token,
      expires_in: result.expires_in,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : "Failed to refresh session token";
    const lower = rawMsg.toLowerCase();
    const isExplicitRevocation = lower.includes("invalid") || lower.includes("expired") || lower.includes("revoked") || lower.includes("already used") || lower.includes("not found");

    if (isExplicitRevocation) {
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "INVALID_REFRESH_TOKEN",
          details: rawMsg,
        },
      });
      return;
    }

    console.error(`[Auth /refresh] Transient refresh error: ${rawMsg}`);
    res.status(500).json({
      error: {
        code: "REFRESH_TEMPORARY_FAILURE",
        message: "Unable to refresh session due to temporary server error. Please retry.",
        details: rawMsg,
      },
    });
  }
});

// DEV-SA.1 & DEV-SL.1: POST /api/auth/signup - Teacher registration with 7-day trial & founder alert
authRouter.post("/signup", authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const { email, password, full_name, tenant_name, phone, contact_phone, subject, governorate, account_type, registration_version, education_stages, other_stage } = req.body;

  if (!email || !password || !tenant_name) {
    res.status(400).json({
      error: { code: "BAD_REQUEST", message: "email, password, and tenant_name are required" },
    });
    return;
  }

  try {
    const services = getServices(req as AuthenticatedRequest);
    const authService = services.auth;
    const adminOpsService = services.adminOps;

    const normalizedAccountType: "teacher" | "center" =
      account_type === "center" ? "center" : "teacher";

    const normalizedPhone = typeof phone === "string"
      ? phone
          .trim()
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
          .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      : undefined;

    const normalizedContactPhone = typeof contact_phone === "string" && contact_phone.trim()
      ? contact_phone
          .trim()
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
          .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      : normalizedPhone;

    const result = await authService.signup(
      {
        email,
        password,
        full_name,
        tenant_name,
        phone: normalizedPhone,
        contact_phone: normalizedContactPhone,
        subject,
        governorate,
        account_type: normalizedAccountType,
        registration_version,education_stages,other_stage,
      },
      async (payload) => {
        if (adminOpsService && typeof adminOpsService.alertFounder === "function") {
          await adminOpsService.alertFounder(payload);
        }
        dispatchAdminAlertWebhook({
          event_type: "new_signup",
          teacher_name: payload.teacher_name,
          teacher_email: payload.teacher_email,
          teacher_phone: payload.teacher_phone || normalizedPhone,
          contact_phone: payload.contact_phone || normalizedContactPhone,
          tenant_name: payload.tenant_name,
          account_type: payload.account_type,
          subject: payload.subject,
          governorate: payload.governorate,
          trial_ends_at: payload.trial_ends_at,
          otp_code: payload.otp_code || (result as any)?.otp_code,
          created_at: new Date().toISOString(),
        }).catch((webhookErr) => {
          console.warn("[Auth] Failed to dispatch new_signup webhook:", webhookErr?.message);
        });
      }
    );

    res.status(201).json({
      message: "تم إنشاء الحساب بنجاح. تم إرسال رمز التحقق إلى بريدك الإلكتروني.",
      requires_verification: true,
      email: email.trim().toLowerCase(),
      user: result.user,
      tenant: result.tenant,
    });
  } catch (err: unknown) {
    if (err instanceof Error && (err as Error & { code?: string }).code === "WEAK_PASSWORD") {
      res.status(400).json({ error: { code: "WEAK_PASSWORD", message: err.message } });
      return;
    }

    const errCode = (err as Error & { code?: string })?.code;
    const errMsg = err instanceof Error ? err.message : "";

    // 1. Phone Conflict Check (Evaluated first to prevent substring collision on generic 'مسجل بالفعل')
    const isPhoneConflict =
      errCode === "PHONE_ALREADY_EXISTS" ||
      errMsg.includes("PHONE_ALREADY_EXISTS") ||
      errMsg.includes("رقم الهاتف") ||
      errMsg.includes("بحساب آخر") ||
      errMsg.includes("users_phone_key");

    if (isPhoneConflict) {
      res.status(400).json({
        error: {
          code: "PHONE_ALREADY_EXISTS",
          message: "رقم الهاتف هذا مسجل بالفعل بحساب آخر. يرجى استخدام رقم هاتف آخر أو تسجيل الدخول بحسابك السابق.",
        },
      });
      return;
    }

    // 2. Email Conflict Check
    const isEmailConflict =
      errCode === "USER_ALREADY_EXISTS" ||
      errMsg.includes("USER_ALREADY_EXISTS") ||
      errMsg.includes("البريد الإلكتروني مسجل بالفعل") ||
      errMsg.includes("هذا البريد الإلكتروني مسجل بالفعل") ||
      errMsg.includes("already registered") ||
      errMsg.toLowerCase().includes("user already exists") ||
      errMsg.includes("users_email_partial_key");

    if (isEmailConflict) {
      res.status(400).json({
        error: {
          code: "USER_ALREADY_EXISTS",
          message: "هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول بدلاً من ذلك.",
        },
      });
      return;
    }

    const message = err instanceof Error ? err.message : "فشل إنشاء الحساب";
    res.status(400).json({ error: { code: "AUTH_ERROR", message } });
  }
});

// POST /api/auth/verify-email - Verify 6-digit OTP code and activate session
authRouter.post("/verify-email", authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const code = typeof req.body.code === "string" ? req.body.code.trim() : "";
  const password = typeof req.body.password === "string" ? req.body.password.trim() : undefined;

  if (!email || !code) {
    res.status(400).json({
      error: { code: "BAD_REQUEST", message: "البريد الإلكتروني ورمز التحقق مطلوبان" },
    });
    return;
  }

  try {
    const authService = getServices(req as AuthenticatedRequest).auth;
    const result = await authService.verifyEmail({ email, code, password });

    let verifiedUser: any = result.user;
    if (result.token && result.user?.id) {
      try {
        const client = getScopedSupabaseClient(result.token);
        const { data: uRec } = await client.rpc("get_user_profile", { p_user_id: result.user.id });

        if (uRec) {
          verifiedUser = {
            ...result.user,
            name: uRec.full_name || result.user.name,
            full_name: uRec.full_name || result.user.full_name,
            phone: uRec.phone || (result.user as any)?.phone,
            subject: uRec.subject || (result.user as any)?.subject,
            role: uRec.role || (result.user as any)?.role,
            tenant_id: uRec.tenant_id || (result.user as any)?.tenant_id,
            has_security_pin: profileHasSecurityPin(uRec),
          };
        }
      } catch (_) {}
    }

    res.json({
      message: result.message,
      verified: true,
      user: verifiedUser,
      token: result.token,
      refresh_token: result.refresh_token,
      expires_in: result.expires_in,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "فشل التحقق من البريد الإلكتروني";
    res.status(400).json({ error: { code: "VERIFICATION_FAILED", message } });
  }
});

// POST /api/auth/resend-verification - Resend OTP code with rate limit cooldown
authRouter.post("/resend-verification", authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";

  if (!email) {
    res.status(400).json({
      error: { code: "BAD_REQUEST", message: "البريد الإلكتروني مطلوب" },
    });
    return;
  }

  try {
    const authService = getServices(req as AuthenticatedRequest).auth;
    const result = await authService.resendVerification({ email });

    if (result.otp_code && result.phone) {
      dispatchAdminAlertWebhook({
        event_type: "otp_verification",
        teacher_name: result.full_name || "أستاذنا",
        teacher_email: email,
        teacher_phone: result.phone,
        otp_code: result.otp_code,
        created_at: new Date().toISOString(),
      }).catch(() => {});
    }

    res.json({
      message: result.message,
      success: true,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "تعذر إعادة إرسال الرمز";
    res.status(400).json({ error: { code: "RESEND_FAILED", message } });
  }
});

// DEV-PR.1: POST /api/auth/forgot-password - Request password reset email
authRouter.post("/forgot-password", authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  if (!email) {
    res.status(400).json({ error: { code: "BAD_REQUEST", message: "Email is required" } });
    return;
  }

  try {
    const { redirectTo } = req.body;
    const reqOrigin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : undefined);
    const targetRedirect = redirectTo || (reqOrigin ? `${reqOrigin}/` : "https://centerly-eg.com/");

    const authService = getServices(req as AuthenticatedRequest).auth;
    await authService.forgotPassword(email, targetRedirect);

    res.json({
      message: "If that email is registered, a password recovery link has been sent.",
    });
  } catch (err: unknown) {
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Password reset request failed" } });
  }
});

// DEV-PR.1: POST /api/auth/reset-password - Complete password reset using user session/token
authRouter.post("/reset-password", authRateLimiter, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  // Recovery is explicit: a staff session/cookie must not replace the email-link token.
  const token = req.body.token;
  // SEC-HOTFIX: Unified contract on 'password' with fallback support for 'new_password'
  const password = req.body.password || req.body.new_password;

  if (typeof token!=='string' || !token.trim() || typeof password!=='string' || !password) {
    res.status(400).json({
      error: { code: "BAD_REQUEST", message: "token and password are required" },
    });
    return;
  }

  try {
    const authService = getServices(req).auth;
    await authService.resetPassword({ token, password });

    res.json({
      message: "Password updated successfully. You can now login with your new password.",
    });
  } catch (err: unknown) {
    if(err instanceof PasswordRecoveryError){res.status(err.code==='RESET_RATE_LIMIT'?429:400).json({error:{code:err.code,message:err.message}});return;}
    if (err instanceof Error && (err as Error & { code?: string }).code === "WEAK_PASSWORD") {
      res.status(400).json({ error: { code: "WEAK_PASSWORD", message: err.message } });
      return;
    }
    const message = err instanceof Error ? err.message : "Password reset failed";
    res.status(400).json({ error: { code: "RESET_FAILED", message } });
  }
});

// DEV-PR.2: POST /api/auth/change-password - Change password for authenticated user
authRouter.post("/change-password", authenticateUser, authRateLimiter, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const token = req.token;
  const email = req.user?.email || "";
  const { current_password, new_password, password } = req.body;
  const targetNewPassword = new_password || password;

  if (!targetNewPassword) {
    res.status(400).json({
      error: { code: "BAD_REQUEST", message: "new_password is required" },
    });
    return;
  }

  try {
    const authService = getServices(req).auth;
    await authService.changePassword({
      token: token || "",
      email,
      current_password,
      new_password: targetNewPassword,
    });

    res.json({
      success: true,
      message: "تم تحديث كلمة المرور بنجاح.",
    });
  } catch (err: unknown) {
    if (err instanceof Error && (err as Error & { code?: string }).code === "WEAK_PASSWORD") {
      res.status(400).json({ error: { code: "WEAK_PASSWORD", message: err.message } });
      return;
    }
    const msg = err instanceof Error ? err.message : "Failed to change password";
    if (msg.includes("CURRENT_PASSWORD_REQUIRED")) {
      res.status(400).json({error:{code:"CURRENT_PASSWORD_REQUIRED",message:"اكتب كلمة المرور الحالية أو استخدم رابط تعيين كلمة المرور من بريدك"}});return;
    }
    if (msg.includes("CURRENT_PASSWORD_INCORRECT") || msg.includes("Invalid login credentials")) {
      res.status(400).json({ error: { code: "CURRENT_PASSWORD_INCORRECT", message: "كلمة المرور الحالية غير صحيحة" } });
      return;
    }
    res.status(400).json({ error: { code: "CHANGE_PASSWORD_FAILED", message: msg } });
  }
});

// POST /api/auth/validate-password - Validates password strength policy
authRouter.post("/validate-password", (req: Request, res: Response): void => {
  const { password } = req.body;
  const authService = getServices(req as AuthenticatedRequest).auth;
  const result = authService.validatePassword(password || "");
  res.json(result);
});

// POST /api/auth/logout - End the current bearer-token session.
authRouter.post("/logout", (_req: Request, res: Response): void => {
  res.status(200).json({ message: "Logged out successfully" });
});

// GET /api/auth/me - Return authenticated user profile
authRouter.get("/me", authenticateUser, (req: AuthenticatedRequest, res: Response): void => {
  // Never return a verification secret, even if an older session still carries it.
  const { financial_pin: _financialPin, ...safeUser } = (req.user || {}) as Record<string, unknown>;
  res.json({ user: safeUser });
});

function teacherPhoneContext(req:AuthenticatedRequest){
 const pageOrigin=req.get('Origin');if(!trustedPortalOrigin(pageOrigin) && !(process.env.NODE_ENV!=='production' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(pageOrigin || '')))throw Object.assign(new Error('افتح تأكيد الرقم من موقع المنصة'),{status:403});
 return {db:getServiceSupabaseClient(),args:{p_user:req.user!.id,p_tenant:req.user!.tenant_id,p_origin:pageOrigin}};
}
function phoneFailure(res:Response,error:unknown){const e=error as Error & {status?:number};res.status(error instanceof z.ZodError?400:e.status || 503).json({error:{message:error instanceof z.ZodError?'راجع كود التأكيد':e.status?e.message:'تعذر تأكيد الرقم الآن'}});}
authRouter.post('/phone/info',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{z.object({}).strict().parse(req.body);const {db,args}=teacherPhoneContext(req);const info=checkedOtpResult(await otpRpc(db,'teacher_phone_verification',{...args,p_action:'info',p_data:{}}));res.set('Cache-Control','no-store').json({...info,...await phoneOtpInfo()});}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/challenge',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{z.object({}).strict().parse(req.body);const {db,args}=teacherPhoneContext(req);res.set('Cache-Control','no-store').json(await preparePhoneOtp(db,'teacher',req.ip || '',(action,data={})=>otpRpc(db,'teacher_phone_verification',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!}));}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/request',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{const input=teacherOtpRequest.parse(req.body);const {db,args}=teacherPhoneContext(req);res.set('Cache-Control','no-store').json(await requestPhoneOtp(db,'teacher',req.ip || '',(action,data={})=>otpRpc(db,'teacher_phone_verification',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!},input.proof));}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/verify',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{const input=teacherOtpVerify.parse(req.body),{db,args}=teacherPhoneContext(req);res.set('Cache-Control','no-store').json(await verifyPhoneOtp(db,'teacher',(action,data={})=>otpRpc(db,'teacher_phone_verification',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!},input.challenge_id,input.code));}catch(error){phoneFailure(res,error);}
});

// Separate, purpose-bound OTP: a candidate number never replaces the saved one before proof.
authRouter.post('/phone/change/begin',authenticateUser,authRateLimiter,async(req:AuthenticatedRequest,res)=>{
 try{const input=z.object({phone:z.string().min(7).max(25)}).strict().parse(req.body),{db,args}=teacherPhoneContext(req);const info=checkedOtpResult(await otpRpc(db,'teacher_phone_change',{...args,p_action:'begin',p_data:input}));res.set('Cache-Control','no-store').json({...info,...await phoneOtpInfo()});}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/change/challenge',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{z.object({}).strict().parse(req.body);const {db,args}=teacherPhoneContext(req);res.set('Cache-Control','no-store').json(await preparePhoneOtp(db,'teacher-change',req.ip || '',(action,data={})=>otpRpc(db,'teacher_phone_change',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!}));}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/change/request',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{const input=teacherOtpRequest.parse(req.body),{db,args}=teacherPhoneContext(req);res.set('Cache-Control','no-store').json(await requestPhoneOtp(db,'teacher-change',req.ip || '',(action,data={})=>otpRpc(db,'teacher_phone_change',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!},input.proof));}catch(error){phoneFailure(res,error);}
});
authRouter.post('/phone/change/verify',authenticateUser,async(req:AuthenticatedRequest,res)=>{
 try{const input=teacherOtpVerify.parse(req.body),{db,args}=teacherPhoneContext(req);const info=checkedOtpResult(await otpRpc(db,'teacher_phone_change',{...args,p_action:'info',p_data:{}}));if(info.verified && info.challenge_id===input.challenge_id){res.set('Cache-Control','no-store').json(info);return;}res.set('Cache-Control','no-store').json(await verifyPhoneOtp(db,'teacher-change',(action,data={})=>otpRpc(db,'teacher_phone_change',{...args,p_action:action,p_data:data}),{subject:args.p_user,origin:args.p_origin!},input.challenge_id,input.code));}catch(error){phoneFailure(res,error);}
});
