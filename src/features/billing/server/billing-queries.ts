import "server-only";
import { prisma } from "@/lib/prisma";
import type { PlanId } from "@/lib/plans";

export interface SubscriptionInfo {
  plan: PlanId;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  hasStripeSubscription: boolean;
}

export async function getSubscription(userId: string): Promise<SubscriptionInfo> {
  const sub = await prisma.subscription.findUnique({
    where: { userId },
    select: {
      plan: true,
      status: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
      stripeSubscriptionId: true,
    },
  });

  if (!sub) {
    return {
      plan: "free",
      status: "active",
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      hasStripeSubscription: false,
    };
  }

  return {
    plan: sub.plan as PlanId,
    status: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    hasStripeSubscription: !!sub.stripeSubscriptionId,
  };
}
