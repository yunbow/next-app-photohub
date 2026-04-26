"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BackLink } from "@/components/common/BackLink";
import { PLANS, PLAN_ORDER, type PlanId } from "@/lib/plans";
import type { SubscriptionInfo } from "@/features/billing/server/billing-queries";
import { Check, X, CreditCard, Loader2, ImageIcon, Lock, Pencil } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

interface BillingContentProps {
  subscription: SubscriptionInfo;
}

const PLAN_LABELS: Record<PlanId, string> = { free: "Free", basic: "Basic", premium: "Premium" };
const STATUS_LABELS: Record<string, string> = {
  active: "有効", canceled: "キャンセル済み", past_due: "支払い遅延", trialing: "トライアル中",
};

// 全プランの機能比較定義
const FEATURE_ROWS = [
  {
    label: "月間アップロード枚数",
    icon: <ImageIcon className="h-4 w-4" />,
    free: "10枚/月",
    basic: "100枚/月",
    premium: "無制限",
  },
  {
    label: "ストレージ",
    icon: null,
    free: "1GB",
    basic: "10GB",
    premium: "100GB",
  },
  {
    label: "フォロワー限定・非公開設定",
    icon: <Lock className="h-4 w-4" />,
    free: false,
    basic: true,
    premium: true,
  },
  {
    label: "写真編集（フィルター・回転）",
    icon: <Pencil className="h-4 w-4" />,
    free: false,
    basic: false,
    premium: true,
  },
  {
    label: "サポート",
    icon: null,
    free: "基本",
    basic: "メール",
    premium: "優先",
  },
] as const;

function FeatureCell({ value }: { value: boolean | string }) {
  if (typeof value === "boolean") {
    return value
      ? <Check className="h-4 w-4 text-primary mx-auto" />
      : <X className="h-4 w-4 text-muted-foreground mx-auto" />;
  }
  return <span className="text-sm">{value}</span>;
}

export function BillingContent({ subscription }: BillingContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("プランを変更しました");
      router.replace("/settings/billing");
    }
    if (searchParams.get("canceled") === "true") {
      toast.info("プランの変更をキャンセルしました");
      router.replace("/settings/billing");
    }
  }, [searchParams, router]);

  const handleUpgrade = async (planId: PlanId) => {
    setLoadingPlan(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch {
      toast.error("決済ページの読み込みに失敗しました");
      setLoadingPlan(null);
    }
  };

  const handlePortal = async () => {
    setLoadingPortal(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch {
      toast.error("管理ポータルの読み込みに失敗しました");
      setLoadingPortal(false);
    }
  };

  const currentPlanIndex = PLAN_ORDER.indexOf(subscription.plan);

  return (
    <div className="container max-w-3xl py-8">
      <BackLink href="/settings" label="設定に戻る" />
      <h1 className="text-2xl font-bold mb-6">サブスクリプション</h1>

      <div className="space-y-8">
        {/* Current plan summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              現在のプラン
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Badge variant={subscription.plan === "free" ? "secondary" : "default"} className="text-sm px-3 py-1">
                {PLAN_LABELS[subscription.plan]}
              </Badge>
              <span className="text-sm text-muted-foreground">{STATUS_LABELS[subscription.status] ?? subscription.status}</span>
            </div>
            {subscription.currentPeriodEnd && (
              <p className="text-sm text-muted-foreground">
                {subscription.cancelAtPeriodEnd ? "解約予定日: " : "次回更新日: "}
                {format(subscription.currentPeriodEnd, "yyyy年M月d日", { locale: ja })}
              </p>
            )}
            {subscription.hasStripeSubscription && (
              <Button variant="outline" size="sm" onClick={handlePortal} disabled={loadingPortal}>
                {loadingPortal && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                サブスクリプションを管理
              </Button>
            )}
          </CardContent>
        </Card>

        {/* プランカード */}
        <div className="grid gap-4 sm:grid-cols-3">
          {PLAN_ORDER.map((planId) => {
            const plan = PLANS[planId];
            const isCurrent = subscription.plan === planId;
            const isUpgrade = PLAN_ORDER.indexOf(planId) > currentPlanIndex;

            return (
              <Card key={planId} className={isCurrent ? "border-primary ring-1 ring-primary" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    {isCurrent && <Badge variant="secondary" className="text-xs">現在</Badge>}
                  </div>
                  <p className="text-2xl font-bold mt-1">
                    {plan.price === 0 ? "無料" : `¥${plan.price.toLocaleString()}`}
                    {plan.price > 0 && <span className="text-sm font-normal text-muted-foreground">/月</span>}
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-1.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {isUpgrade && planId !== "free" && (
                    <Button
                      className="w-full mt-2"
                      size="sm"
                      onClick={() => handleUpgrade(planId)}
                      disabled={loadingPlan !== null}
                    >
                      {loadingPlan === planId && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {plan.name} にアップグレード
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 機能比較テーブル */}
        <div>
          <h2 className="text-lg font-semibold mb-4">機能比較</h2>
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="text-left px-4 py-3 font-medium">機能</th>
                  {PLAN_ORDER.map((planId) => (
                    <th key={planId} className="text-center px-3 py-3 font-medium">
                      <span className={subscription.plan === planId ? "text-primary font-bold" : ""}>
                        {PLAN_LABELS[planId]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_ROWS.map((row, i) => (
                  <tr key={row.label} className={i % 2 === 0 ? "" : "bg-muted/30"}>
                    <td className="px-4 py-3 flex items-center gap-2 text-muted-foreground">
                      {row.icon}
                      {row.label}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <FeatureCell value={row.free} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <FeatureCell value={row.basic} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <FeatureCell value={row.premium} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 制限の説明 */}
        {subscription.plan === "free" && (
          <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Freeプランの制限</p>
              <ul className="mt-2 space-y-1 text-sm text-amber-700 dark:text-amber-300">
                <li>・ 月間10枚を超えると写真をアップロードできません</li>
                <li>・ 写真の公開設定は「パブリック」のみ利用可能です</li>
                <li>・ 写真編集（フィルター・回転）はPremiumプランで利用できます</li>
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
