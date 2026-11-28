import { config } from "../../shared/config/index.js";

export class PasswordRecoveryError extends Error {
  constructor(
    public code: string,
    message: string
  ) {
    super(message);
  }
}

// Supabase Auth validates the supplied user token. A global Authorization header
// on a database client does not populate auth-js's in-memory auth session.
// Use the authenticated user endpoint, never the service-role admin endpoint.
export async function updatePasswordForAccessToken(
  token: string,
  password: string,
  fetcher: typeof fetch = fetch
): Promise<void> {
  if (typeof token !== "string" || !token.trim() || token.length > 16384)
    throw new PasswordRecoveryError(
      "RESET_LINK_INVALID",
      "رابط الاستعادة غير صالح. اطلب رابطًا جديدًا من نسيت كلمة المرور."
    );
  let response: Response;
  try {
    response = await fetcher(config.supabaseUrl.replace(/\/$/, "") + "/auth/v1/user", {
      method: "PUT",
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new PasswordRecoveryError(
      "RESET_TEMPORARY",
      "تعذر الاتصال لتحديث كلمة المرور. حاول مرة أخرى."
    );
  }
  const data = (await response.json().catch(() => ({}))) as {
    id?: string;
    code?: string;
    error_code?: string;
  };
  if (response.status === 401 || response.status === 403)
    throw new PasswordRecoveryError(
      "RESET_LINK_INVALID",
      "رابط الاستعادة انتهى أو لم يعد صالحًا. اطلب رابطًا جديدًا من نسيت كلمة المرور."
    );
  if (response.status === 429)
    throw new PasswordRecoveryError(
      "RESET_RATE_LIMIT",
      "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى."
    );
  if (data.code === "same_password" || data.error_code === "same_password")
    throw new PasswordRecoveryError(
      "RESET_SAME_PASSWORD",
      "اختَر كلمة مرور جديدة مختلفة عن الحالية."
    );
  if (!response.ok || !data.id)
    throw new PasswordRecoveryError(
      "RESET_FAILED",
      "تعذر تحديث كلمة المرور. حاول مجددًا أو اطلب رابط استعادة جديدًا."
    );
}
