import {getServiceSupabaseClient} from "../../supabase.js";
import {readNativeCrm,createNativeLead,updateNativeLead} from "./nativeCrm.js";
import {readOutreach, updateOutreach, OutreachError} from "./outreach.js";
import { Router, Response } from "express";
import { AuthenticatedRequest } from "../../shared/types/index.js";
import { requireAdmin } from "../../shared/middleware/auth.js";
import { getServices } from "../../composition.js";

export const adminRouter = Router();

// Apply requireAdmin to all routes in this router
adminRouter.use(requireAdmin);

// GET /api/admin/tenants - Admin only: view all tenants across system
adminRouter.get("/tenants", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminOpsService = getServices(req).adminOps;
    const tenants = await adminOpsService.listTenants();
    res.json({ tenants });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to list tenants";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// GET /api/admin/overview - Admin only: platform metrics overview
adminRouter.get("/overview", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminOpsService = getServices(req).adminOps;
    const metrics = await adminOpsService.getOverview();
    res.json({ metrics });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to get platform metrics";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// DEV-SL.3: GET /api/admin/payment-proofs - List pending/all payment proofs
adminRouter.get("/payment-proofs", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { status } = req.query;

  try {
    const adminOpsService = getServices(req).adminOps;
    const proofs = await adminOpsService.listPaymentProofs(
      typeof status === "string" ? status : undefined
    );
    res.json({ payment_proofs: proofs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to list payment proofs";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// DEV-SL.3: POST /api/admin/payment-proofs/:id/approve - Approve payment & extend subscription by specified days (default 30)
adminRouter.post(
  "/payment-proofs/:id/approve",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const adminId = req.user!.id;
    const { id: proofId } = req.params;
    const { extend_days } = req.body || {};

    try {
      const adminOpsService = getServices(req).adminOps;
      const result = await adminOpsService.approvePaymentProof(
        proofId,
        adminId,
        extend_days ? Number(extend_days) : 30
      );
      res.json(result);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "PROOF_NOT_FOUND") {
        res.status(404).json({ error: { code: "NOT_FOUND", message: "Payment proof not found" } });
        return;
      }
      const message = err instanceof Error ? err.message : "Failed to approve payment proof";
      res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
    }
  }
);

// DEV-SL.3: POST /api/admin/payment-proofs/:id/reject - Reject payment proof
adminRouter.post(
  "/payment-proofs/:id/reject",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const adminId = req.user!.id;
    const { id: proofId } = req.params;
    const { reason } = req.body;

    try {
      const adminOpsService = getServices(req).adminOps;
      const result = await adminOpsService.rejectPaymentProof(proofId, adminId, reason);
      res.json(result);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "PROOF_NOT_FOUND") {
        res.status(404).json({ error: { code: "NOT_FOUND", message: "Payment proof not found" } });
        return;
      }
      const message = err instanceof Error ? err.message : "Failed to reject payment proof";
      res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
    }
  }
);

// DEV-SL.5: POST /api/admin/tenants/:id/subscription - Manual status override / soft deactivation
adminRouter.post(
  "/tenants/:id/subscription",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: tenantId } = req.params;
    const { status, extend_days, soft_delete, tier, subscription_tier, plan } = req.body;

    try {
      const adminOpsService = getServices(req).adminOps;
      const tenant = await adminOpsService.updateSubscription(tenantId, {
        status,
        extend_days,
        soft_delete,
        tier: tier || subscription_tier || plan,
      });
      res.json({ message: "Tenant subscription updated successfully", tenant });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to update tenant subscription";
      res.status(400).json({ error: { code: "BAD_REQUEST", message } });
    }
  }
);

// DELETE /api/admin/tenants/:id - Permanently delete a test teacher/tenant
adminRouter.delete(
  "/tenants/:id",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: tenantId } = req.params;
    try {
      const adminOpsService = getServices(req).adminOps;
      await adminOpsService.deleteTenant(tenantId);
      res.json({ message: "تم حذف حساب المعلم بنجاح" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "فشل حذف حساب المعلم";
      res.status(400).json({ error: { code: "BAD_REQUEST", message } });
    }
  }
);

// POST /api/admin/tenants/:id/archive - Archive / soft-delete a teacher
adminRouter.post(
  "/tenants/:id/archive",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: tenantId } = req.params;
    try {
      const adminOpsService = getServices(req).adminOps;
      const tenant = await adminOpsService.archiveTenant(tenantId);
      res.json({ message: "تم أرشفة المعلم واستبعاده من الحسابات بنجاح", tenant });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "فشل أرشفة حساب المعلم";
      res.status(400).json({ error: { code: "BAD_REQUEST", message } });
    }
  }
);

// POST /api/admin/tenants/:id/restore - Restore an archived teacher
adminRouter.post(
  "/tenants/:id/restore",
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { id: tenantId } = req.params;
    try {
      const adminOpsService = getServices(req).adminOps;
      const tenant = await adminOpsService.restoreTenant(tenantId);
      res.json({ message: "تم استعادة حساب المعلم من الأرشيف بنجاح", tenant });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "فشل استعادة المعلم";
      res.status(400).json({ error: { code: "BAD_REQUEST", message } });
    }
  }
);

// Admin-level Gift Codes Management
adminRouter.get("/gift-codes", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const billingService = getServices(req).billing;
    const codes = await billingService.listGiftCodes();
    res.json({ gift_codes: codes });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to list gift codes";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

adminRouter.post("/gift-codes", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const billingService = getServices(req).billing;
    const code = await billingService.createGiftCode(req.body);
    res.status(201).json({ message: "Gift code created successfully", gift_code: code });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create gift code";
    res.status(400).json({ error: { code: "BAD_REQUEST", message } });
  }
});

adminRouter.patch("/gift-codes/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const billingService = getServices(req).billing;
    const code = await billingService.updateGiftCode(id, req.body);
    res.json({ message: "Gift code updated successfully", gift_code: code });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update gift code";
    res.status(400).json({ error: { code: "BAD_REQUEST", message } });
  }
});

adminRouter.delete("/gift-codes/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const billingService = getServices(req).billing;
    await billingService.deleteGiftCode(id);
    res.json({ message: "Gift code deleted successfully" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete gift code";
    res.status(400).json({ error: { code: "BAD_REQUEST", message } });
  }
});

// POST /api/admin/test-webhook - Admin only: test automation alert webhook
adminRouter.post("/test-webhook", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminOpsService = getServices(req).adminOps;
    const result = await adminOpsService.testWebhookAlert(req.user!.id);
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to test webhook";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// POST /api/admin/purge-test-data - Admin only: safely clean test accounts and test payment proofs
adminRouter.post("/purge-test-data", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const adminOpsService = getServices(req).adminOps;
    const result = await adminOpsService.purgeTestData(req.user!.id);
    res.json({ message: "تم تنظيف بيانات التجربة بنجاح", ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to purge test data";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  }
});

// The router-level requireAdmin guard protects both CRM read and write operations.
adminRouter.get("/outreach", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try { res.json(req.query.source === "legacy" ? await readOutreach(process.env.AIRTABLE_API_KEY || "") : await readNativeCrm(getServiceSupabaseClient())); }
  catch (error) { res.status(error instanceof OutreachError ? error.status : 502).json({ error: { code: "OUTREACH_UNAVAILABLE", message: error instanceof OutreachError ? error.message : "تعذر الاتصال بمصدر العملاء. أعد المحاولة." } }); }
});
adminRouter.patch("/outreach/:id", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try { res.json(req.params.id.startsWith("rec") ? await updateOutreach(process.env.AIRTABLE_API_KEY || "", req.params.id, req.body) : await updateNativeLead(getServiceSupabaseClient(),req.params.id,req.body)); }
  catch (error) { res.status(error instanceof OutreachError ? error.status : 502).json({ error: { code: "OUTREACH_SAVE_FAILED", message: error instanceof OutreachError ? error.message : "تعذر حفظ المتابعة. أعد المحاولة." } }); }
});

adminRouter.post("/outreach", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
 try { res.json(await createNativeLead(getServiceSupabaseClient(),req.user!.id,req.body)); }
 catch(error) { res.status(error instanceof OutreachError ? error.status : 502).json({error:{code:"CRM_CREATE_FAILED",message:error instanceof OutreachError?error.message:"تعذر إضافة العميل. أعد المحاولة."}}); }
});
