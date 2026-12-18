import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const reviewsCol = () => db.collection("reviews");
const ordersCol = () => db.collection("orders");

function makeError(statusCode: number, message: string) {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

export async function createReview(
  reviewerId: string,
  data: { orderId: string; rating: number; comment: string },
) {
  if (!ObjectId.isValid(data.orderId)) {
    throw makeError(400, "Invalid order ID");
  }

  const order = await ordersCol().findOne({ _id: new ObjectId(data.orderId) });
  if (!order) {
    throw makeError(404, "Order not found");
  }

  if (String(order.buyerId) !== reviewerId) {
    throw makeError(403, "Forbidden: you can only review your own orders");
  }

  if (order.status !== "delivered") {
    throw makeError(400, "You can only review an order after it is delivered");
  }

  const existing = await reviewsCol().findOne({ orderId: data.orderId });
  if (existing) {
    throw makeError(400, "You have already reviewed this order");
  }

  const doc = {
    orderId: data.orderId,
    reviewerId,
    sellerId: String(order.sellerId),
    listingId: String(order.listingId),
    rating: data.rating,
    comment: data.comment.trim(),
    createdAt: new Date(),
  };

  const result = await reviewsCol().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getSellerReviews(sellerId: string) {
  const reviews = await reviewsCol()
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();

  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews
          ).toFixed(1),
        )
      : 0;

  return { reviews, totalReviews, avgRating };
}

export async function getMyReviews(reviewerId: string) {
  return reviewsCol().find({ reviewerId }).sort({ createdAt: -1 }).toArray();
}

export async function getAllReviewsAdmin() {
  return reviewsCol().find({}).sort({ createdAt: -1 }).toArray();
}

export async function deleteReviewAdmin(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return reviewsCol().findOneAndDelete({ _id: new ObjectId(id) });
}
