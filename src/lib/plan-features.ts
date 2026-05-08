import type { PlanId } from "@/lib/plans";

export const MONTHLY_PHOTO_LIMITS: Record<PlanId, number | null> = {
  free: 10,
  basic: 100,
  premium: null,
};

export function canUseNonPublicVisibility(plan: PlanId): boolean {
  return plan === "basic" || plan === "premium";
}

export function canUsePhotoEditor(plan: PlanId): boolean {
  return plan === "premium";
}

export function getMonthlyPhotoLimit(plan: PlanId): number | null {
  return MONTHLY_PHOTO_LIMITS[plan];
}
