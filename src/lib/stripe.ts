import "server-only";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set");
}

const config: Stripe.StripeConfig = {
  apiVersion: "2026-02-25.clover",
};

// ローカル開発: STRIPE_API_BASE が設定されている場合は stripe-mock に接続
if (process.env.STRIPE_API_BASE) {
  const url = new URL(process.env.STRIPE_API_BASE);
  config.host = url.hostname;
  config.port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
  config.protocol = url.protocol.replace(":", "") as "http" | "https";
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, config);
