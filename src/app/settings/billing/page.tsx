import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSubscription } from "@/features/billing/server/billing-queries";
import { BillingContent } from "@/features/billing/components/BillingContent";
import { Suspense } from "react";

export const metadata = { title: "サブスクリプション" };

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const subscription = await getSubscription(session.user.id);

  return (
    <Suspense>
      <BillingContent subscription={subscription} />
    </Suspense>
  );
}
