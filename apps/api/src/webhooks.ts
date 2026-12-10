import type { FastifyInstance } from "fastify";
import type Stripe from "stripe";
import { mapStripeStatus } from "@knust/shared";
import {
  CHECKOUT_PLAN_IDS,
  type CheckoutPlanId,
  type ServerEnv,
} from "@knust/validation";
import type { BillingStore } from "./billing/store.js";
import type { SalesAlertStore } from "./billing/sales-alerts-store.js";
import { PRICE_ENV_BY_PLAN } from "./checkout.js";
import { alertFromEvent, type createSalesAlertDispatcher } from "./sales-alerts.js";

export interface WebhookSalesAlerts {
  store: SalesAlertStore;
  dispatcher: ReturnType<typeof createSalesAlertDispatcher>;
}

// Vercel freezes the function after the response, so alert work is awaited within ONE budget
// shared by enqueue, dispatch and sweep of the request.
const ALERT_BUDGET_MS = 4000;

export type StripeWebhookClient = {
  webhooks: {
    constructEvent(
      payload: Buffer,
      header: string,
      secret: string,
    ): Stripe.Event;
  };
};

/** Exactly the events the Dashboard endpoint must subscribe to. */
export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "charge.refunded",
  "charge.dispute.created",
  "invoice.paid",
] as const;

const UNAVAILABLE = {
  error: { code: "webhook_unavailable", message: "Webhook unavailable" },
};
const BAD_REQUEST = {
  error: { code: "request_error", message: "Invalid webhook request" },
};

const refId = (
  ref: string | { id: string } | null | undefined,
): string | null => (typeof ref === "string" ? ref : (ref?.id ?? null));

const isPlanId = (v: unknown): v is CheckoutPlanId =>
  (CHECKOUT_PLAN_IDS as readonly unknown[]).includes(v);

async function fulfillSession(
  store: BillingStore,
  session: Stripe.Checkout.Session,
): Promise<void> {
  const paid =
    session.payment_status === "paid" ||
    session.payment_status === "no_payment_required";
  const email = session.customer_details?.email?.toLowerCase();
  if (!email) return;

  if (session.mode === "payment") {
    const planId = session.metadata?.plan_id;
    if (!isPlanId(planId)) return;
    // Unpaid (Pix pending) is recorded without entitlement; async_payment_succeeded upgrades it.
    await store.upsertPurchase({
      stripeCheckoutSessionId: session.id,
      email,
      planId,
      paymentStatus: paid ? "paid" : session.payment_status,
      stripePaymentIntentId: refId(session.payment_intent),
    });
    return;
  }

  if (session.mode === "subscription" && paid) {
    const customerId = refId(session.customer);
    if (customerId)
      await store.upsertCustomer({ stripeCustomerId: customerId, email });
  }
}

async function syncSubscription(
  store: BillingStore,
  env: ServerEnv,
  sub: Stripe.Subscription,
  eventCreated: number,
): Promise<void> {
  const customerId = refId(sub.customer);
  if (!customerId) return;
  const items = sub.items.data;
  const plans = items.map(
    (i) =>
      CHECKOUT_PLAN_IDS.find((p) => env[PRICE_ENV_BY_PLAN[p]] === i.price.id) ??
      null,
  );
  // ponytail: plan_id is null when any price is off the allowlist (or there are no items).
  // Consumers must not grant access without a known plan_id.
  const planId =
    plans.length > 0 && plans.every((p) => p !== null)
      ? (plans[0] ?? null)
      : null;
  // API 2026-11-18: the period lives on the item, not on the subscription.
  const periodEnds = items.map((i) => i.current_period_end);
  await store.upsertSubscription({
    stripeSubscriptionId: sub.id,
    stripeCustomerId: customerId,
    email: null, // the store resolves it from the customer (either event order)
    planId,
    status: mapStripeStatus(sub.status),
    currentPeriodEnd:
      periodEnds.length > 0 ? new Date(Math.max(...periodEnds) * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    lastEventAt: new Date(eventCreated * 1000),
  });
}

async function handleEvent(
  store: BillingStore,
  env: ServerEnv,
  event: Stripe.Event,
): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return fulfillSession(store, event.data.object);
    case "checkout.session.async_payment_failed":
      return store.markPurchaseFailed(event.data.object.id);
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return syncSubscription(store, env, event.data.object, event.created);
    // ponytail: refunds/disputes only revoke one-time purchases (matched by payment_intent).
    // Subscription charges are not revoked here; evolution: map charge -> invoice -> subscription
    // and cancel or flag the subscription row.
    case "charge.refunded": {
      const charge = event.data.object;
      const pi = refId(charge.payment_intent);
      // Full refunds only; partial refunds keep access.
      if (pi && charge.refunded)
        await store.markPurchaseRefunded(pi, new Date(event.created * 1000));
      return;
    }
    case "charge.dispute.created": {
      const pi = refId(event.data.object.payment_intent);
      if (pi)
        await store.markPurchaseDisputed(pi, new Date(event.created * 1000));
      return;
    }
    default:
      return;
  }
}

export function registerWebhookRoutes(
  app: FastifyInstance,
  deps: {
    env: ServerEnv;
    stripe?: Partial<StripeWebhookClient>;
    store?: BillingStore;
    salesAlerts?: WebhookSalesAlerts;
  },
): void {
  // Own scope: the raw-body JSON parser must not leak to other routes.
  void app.register(async (scope) => {
    scope.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req, body, done) => done(null, body),
    );

    // Generous limit: Stripe delivers from shared IPs; the signature is the real gate.
    scope.post(
      "/webhooks/stripe",
      {
        bodyLimit: 262_144,
        config: { rateLimit: { max: 600, timeWindow: "1 minute" } },
      },
      async (req, reply) => {
        const secret = deps.env.STRIPE_WEBHOOK_SECRET;
        const { stripe, store } = deps;
        if (!secret || !stripe?.webhooks || !store)
          return reply.status(503).send(UNAVAILABLE);

        const signature = req.headers["stripe-signature"];
        if (typeof signature !== "string" || !Buffer.isBuffer(req.body))
          return reply.status(400).send(BAD_REQUEST);

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(req.body, signature, secret);
        } catch {
          return reply.status(400).send(BAD_REQUEST);
        }

        // Alert work never changes the HTTP outcome: every failure is logged (ids only) and swallowed.
        const alerts = deps.salesAlerts?.dispatcher.enabled
          ? deps.salesAlerts
          : undefined;
        let deadline: number | undefined; // starts at the first alert step
        const isolated = async (
          alertKey: string | undefined,
          work: () => Promise<unknown>,
        ) => {
          deadline ??= Date.now() + ALERT_BUDGET_MS;
          const remaining = deadline - Date.now();
          if (remaining <= 0) {
            req.log.error(
              { eventId: event.id, alertKey },
              "sales alert step skipped: budget exhausted",
            );
            return;
          }
          let timer: NodeJS.Timeout | undefined;
          try {
            await Promise.race([
              work(),
              new Promise<never>((_, reject) => {
                timer = setTimeout(
                  () => reject(new Error("alert budget exceeded")),
                  remaining,
                );
              }),
            ]);
          } catch {
            req.log.error(
              { eventId: event.id, alertKey },
              "sales alert step failed",
            );
          } finally {
            clearTimeout(timer);
          }
        };

        let alertKey = undefined as string | undefined;
        try {
          if (await store.hasEvent(event.id)) {
            // Duplicate delivery: only opportunistic recovery of due alerts.
            if (alerts) await isolated(undefined, () => alerts.dispatcher.sweep(2));
            return reply.send({ received: true });
          }
          await handleEvent(store, deps.env, event);
          // Enqueue before recordEvent: a crash in between is retried by Stripe (enqueue is idempotent),
          // while enqueue after recordEvent could lose the alert. A failing enqueue is only logged.
          if (alerts) {
            await isolated(undefined, async () => {
              const alert = alertFromEvent(event, deps.env);
              if (!alert) return;
              await alerts.store.enqueue(alert);
              alertKey = alert.alertKey;
            });
          }
          await store.recordEvent(event.id, event.type);
        } catch (err) {
          // Nothing recorded: Stripe retries; handlers are idempotent.
          req.log.error(
            { eventId: event.id, eventType: event.type },
            "webhook handler failed",
          );
          throw err;
        }
        if (alerts && alertKey) {
          const key = alertKey;
          await isolated(key, () => alerts.dispatcher.dispatch(key));
          await isolated(key, () => alerts.dispatcher.sweep(2));
        }
        req.log.info(
          { eventId: event.id, eventType: event.type },
          "webhook processed",
        );
        return reply.send({ received: true });
      },
    );
  });
}
