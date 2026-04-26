export type PlanId = "free" | "basic" | "premium";

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  priceIdEnvKey: string | null;
  features: string[];
  limits: {
    monthlyPhotos: number | null;
    storage: string;
    visibility: "public_only" | "all";
    photoEditor: boolean;
  };
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    priceIdEnvKey: null,
    features: [
      "写真10枚/月",
      "ストレージ1GB",
      "公開設定: パブリックのみ",
      "基本機能",
    ],
    limits: {
      monthlyPhotos: 10,
      storage: "1GB",
      visibility: "public_only",
      photoEditor: false,
    },
  },
  basic: {
    id: "basic",
    name: "Basic",
    price: 980,
    priceIdEnvKey: "STRIPE_BASIC_PRICE_ID",
    features: [
      "写真100枚/月",
      "ストレージ10GB",
      "公開設定: フォロワー限定・非公開",
      "メールサポート",
    ],
    limits: {
      monthlyPhotos: 100,
      storage: "10GB",
      visibility: "all",
      photoEditor: false,
    },
  },
  premium: {
    id: "premium",
    name: "Premium",
    price: 2480,
    priceIdEnvKey: "STRIPE_PREMIUM_PRICE_ID",
    features: [
      "写真無制限",
      "ストレージ100GB",
      "公開設定: すべて",
      "写真編集（フィルター・回転）",
      "優先サポート",
    ],
    limits: {
      monthlyPhotos: null,
      storage: "100GB",
      visibility: "all",
      photoEditor: true,
    },
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "basic", "premium"];

export function getPriceId(planId: PlanId): string | null {
  const plan = PLANS[planId];
  if (!plan.priceIdEnvKey) return null;
  return process.env[plan.priceIdEnvKey] ?? null;
}

export function getPlanFromPriceId(priceId: string): PlanId {
  if (priceId === process.env.STRIPE_BASIC_PRICE_ID) return "basic";
  if (priceId === process.env.STRIPE_PREMIUM_PRICE_ID) return "premium";
  return "free";
}
