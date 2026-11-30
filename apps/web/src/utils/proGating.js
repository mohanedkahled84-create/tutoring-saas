/**
 * Centralized PRO tier check for Centrly
 * Evaluates whether the current teacher/user has active PRO capabilities.
 */
export function isUserPro(user = null, plan = null) {
  if (!user && typeof window !== "undefined") {
    user = window.centrlyApp?.user;
  }
  if (!plan && typeof window !== "undefined") {
    plan = window.centrlyApp?.billingState || window.centrlyApp?.platformBuilderState?.plan;
  }

  if (!user) return false;

  // Platform admins always have full access
  if (user.role === "admin" || user.is_superadmin) {
    return true;
  }

  // Current server entitlements take precedence over cached profile flags.
  const status = plan?.subscription_status || user.subscription_status;
  if (['expired','past_due','deactivated','cancelled','canceled','archived'].includes(status)) return false;
  const limits = plan?.commercial?.limits || plan?.limits;
  const samePlan=!limits?.plan_id || !plan?.subscription_tier || limits.plan_id===plan.subscription_tier;
  if (samePlan && typeof limits?.teaching_platform === 'boolean') {
    return limits.active === true && limits.teaching_platform;
  }
  const currentTier = String(plan?.subscription_tier || user.subscription_tier || user.tier || '').toLowerCase();
  if (currentTier === 'basic_v1') return false;
  if (['pro_v1','max_v1','max'].includes(currentTier)) return true;

  // Explicit flag from platform/settings endpoint
  if (plan && plan.is_pro) {
    return true;
  }

  // Explicit user flags
  if (user.is_pro || user.settings?.is_pro) {
    return true;
  }

  // Tier check (pro, growth, 750, 1500)
  const tier = (
    plan?.subscription_tier ||
    user.subscription_tier ||
    user.tier ||
    plan?.subscription_tier ||
    ""
  ).toLowerCase();

  if (
    tier === "pro" ||
    tier === "growth" ||
    tier.includes("pro") ||
    tier.includes("750") ||
    tier.includes("1500")
  ) {
    return true;
  }

  return false;
}
