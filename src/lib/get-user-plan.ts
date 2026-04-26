import "server-only";
import { prisma } from "@/lib/prisma";
import type { PlanId } from "@/lib/plans";

export async function getUserPlan(userId: string): Promise<PlanId> {
  const sub = await prisma.subscription.findUnique({
    where: { userId },
    select: { plan: true, status: true },
  });
  if (!sub || sub.status === "canceled") return "free";
  return sub.plan as PlanId;
}
