import { ObjectId } from "mongodb";
import Stripe from "stripe";
import { db } from "../../config/db.js";
import { env } from "../../config/env.js";

const ordersCol = () => db.collection("orders");
const paymentsCol = () => db.collection("payments");
const listingsCol = () => db.collection("listings");

function getStripe() {
  if (!env.stripeSecretKey) {
    const err = new Error("Stripe secret key is not configured") as Error & {
      statusCode: number;
    };
    err.statusCode = 500;
    throw err;
  }
  return new Stripe(env.stripeSecretKey);
}

function makeError(statusCode: number, message: string) {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

export async function initStripePayment(orderId: string, buyerId: string) {
  if (!ObjectId.isValid(orderId)) {
    throw makeError(400, "Invalid order ID");
  }

  const order = await ordersCol().findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    throw makeError(404, "Order not found");
  }

  if (String(order.buyerId) !== buyerId) {
    throw makeError(403, "Forbidden: you can only pay for your own order");
  }

  if (["cancelled", "refunded"].includes(String(order.status))) {
    throw makeError(400, "Cannot pay for a cancelled or refunded order");
  }

  if (order.paymentStatus === "paid") {
    throw makeError(400, "Order is already paid");
  }

  const existingPaid = await paymentsCol().findOne({
    orderId,
    status: "paid",
  });
  if (existingPaid) {
    throw makeError(400, "Payment already completed for this order");
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "bdt",
          product_data: {
            name: String(order.listingTitle || "Bechedaw Marketplace Item"),
          },
          unit_amount: Math.round(Number(order.amount) * 100),
        },
        quantity: 1,
      },
    ],
    metadata: {
      orderId,
      buyerId,
    },
    success_url: `${env.clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&orderId=${orderId}`,
    cancel_url: `${env.clientUrl}/payment/failed?orderId=${orderId}`,
  });

  return { url: session.url, sessionId: session.id };
}

export async function verifyStripePayment(sessionId: string, buyerId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== "paid") {
    throw makeError(400, "Payment has not been completed");
  }

  const orderId = session.metadata?.orderId;
  if (!orderId || !ObjectId.isValid(orderId)) {
    throw makeError(400, "Invalid order metadata in payment session");
  }

  const order = await ordersCol().findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    throw makeError(404, "Order not found");
  }

  if (String(order.buyerId) !== buyerId) {
    throw makeError(403, "Forbidden: order does not belong to you");
  }

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.id;

  // Idempotency check: prevent duplicate payment records
  const existingPayment = await paymentsCol().findOne({
    $or: [{ transactionId }, { orderId, status: "paid" }],
  });
  if (existingPayment) {
    return existingPayment;
  }

  const paymentDoc = {
    orderId,
    buyerId: String(order.buyerId),
    sellerId: String(order.sellerId),
    transactionId,
    amount: Number(order.amount),
    method: "stripe",
    status: "paid",
    gatewayResponse: {
      sessionId: session.id,
      paymentStatus: session.payment_status,
      currency: session.currency,
    },
    createdAt: new Date(),
  };

  const result = await paymentsCol().insertOne(paymentDoc);

  await ordersCol().updateOne(
    { _id: new ObjectId(orderId) },
    {
      $set: {
        paymentStatus: "paid",
        status: "confirmed",
        updatedAt: new Date(),
      },
    },
  );

  if (ObjectId.isValid(String(order.listingId))) {
    const listingObjId = new ObjectId(String(order.listingId));
    const listing = await listingsCol().findOne({ _id: listingObjId });
    if (listing) {
      const currentStock =
        typeof listing.stock === "number" ? listing.stock : 1;
      const nextStock = Math.max(0, currentStock - 1);
      await listingsCol().updateOne(
        { _id: listingObjId },
        {
          $set: {
            stock: nextStock,
            ...(nextStock <= 0 ? { status: "sold" } : {}),
            updatedAt: new Date(),
          },
          $inc: { soldCount: 1 },
        },
      );
    }
  }

  return { _id: result.insertedId, ...paymentDoc };
}

export async function getMyPayments(userId: string) {
  return paymentsCol()
    .find({ $or: [{ buyerId: userId }, { sellerId: userId }] })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getAllPaymentsAdmin() {
  return paymentsCol().find({}).sort({ createdAt: -1 }).toArray();
}
