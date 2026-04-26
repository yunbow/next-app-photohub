import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { getPlanFromPriceId } from "@/lib/plans";
import type Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      await handleCheckoutCompleted(session);
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await handleSubscriptionChange(sub, event.type === "customer.subscription.deleted");
      break;
    }
  }

  return NextResponse.json({ received: true });
}

function getPeriodEnd(stripeSub: Stripe.Subscription): Date | null {
  const periodEnd = stripeSub.items.data[0]?.current_period_end;
  return periodEnd ? new Date(periodEnd * 1000) : null;
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const planId = session.metadata?.planId;
  if (!userId || !planId || !session.subscription || !session.customer) return;

  const stripeSubId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription.id;
  const stripeCustomerId =
    typeof session.customer === "string" ? session.customer : session.customer.id;

  const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
  const priceId = stripeSub.items.data[0]?.price.id ?? null;
  const currentPeriodEnd = getPeriodEnd(stripeSub);

  await prisma.subscription.upsert({
    where: { userId },
    create: {
      userId,
      stripeCustomerId,
      stripeSubscriptionId: stripeSubId,
      stripePriceId: priceId,
      plan: planId,
      status: stripeSub.status,
      currentPeriodEnd,
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
    },
    update: {
      stripeCustomerId,
      stripeSubscriptionId: stripeSubId,
      stripePriceId: priceId,
      plan: planId,
      status: stripeSub.status,
      currentPeriodEnd,
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
    },
  });
}

async function handleSubscriptionChange(stripeSub: Stripe.Subscription, isDeleted: boolean) {
  const customerId =
    typeof stripeSub.customer === "string" ? stripeSub.customer : stripeSub.customer.id;

  const existing = await prisma.subscription.findUnique({
    where: { stripeCustomerId: customerId },
  });
  if (!existing) return;

  const priceId = stripeSub.items.data[0]?.price.id ?? null;
  const plan = priceId ? getPlanFromPriceId(priceId) : "free";
  const currentPeriodEnd = getPeriodEnd(stripeSub);

  await prisma.subscription.update({
    where: { stripeCustomerId: customerId },
    data: {
      stripePriceId: priceId,
      plan: isDeleted ? "free" : plan,
      status: stripeSub.status,
      currentPeriodEnd,
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
    },
  });
}
