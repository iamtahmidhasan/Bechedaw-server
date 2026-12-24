import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const reviewsCol = () => db.collection("reviews");
const ordersCol = () => db.collection("orders");
const usersCol = () => db.collection("users");

async function attachReviewers(reviews: Record<string, unknown>[]) {
  const ids = Array.from(
    new Set(
      reviews
        .map((r) => String(r.reviewerId || ""))
        .filter((id) => ObjectId.isValid(id)),
    ),
  );

  if (ids.length === 0) {
    return reviews.map((r) => ({ ...r, reviewer: null }));
  }

  const users = await usersCol()
    .find(
      { _id: { $in: ids.map((id) => new ObjectId(id)) } },
      { projection: { name: 1, email: 1, profileImage: 1 } },
    )
    .toArray();

  const userMap = new Map(
    users.map((u) => [
      u._id.toString(),
      {
        _id: u._id.toString(),
        name: String(u.name || "User"),
        email: String(u.email || ""),
        profileImage: String(u.profileImage || ""),
      },
    ]),
  );

  return reviews.map((r) => ({
    ...r,
    reviewer: userMap.get(String(r.reviewerId)) || null,
  }));
}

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
  const rawReviews = await reviewsCol()
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();

  const totalReviews = rawReviews.length;
  const avgRating =
    totalReviews > 0
      ? Number(
          (
            rawReviews.reduce((sum, r) => sum + Number(r.rating), 0) /
            totalReviews
          ).toFixed(1),
        )
      : 0;

  const reviews = await attachReviewers(rawReviews);
  return { reviews, totalReviews, avgRating };
}

export async function getMyReviews(reviewerId: string) {
  return reviewsCol().find({ reviewerId }).sort({ createdAt: -1 }).toArray();
}

export async function getAllReviewsAdmin() {
  const rawReviews = await reviewsCol().find({}).sort({ createdAt: -1 }).toArray();
  return attachReviewers(rawReviews);
}

export async function deleteReviewAdmin(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return reviewsCol().findOneAndDelete({ _id: new ObjectId(id) });
}

export async function replyToReview(
  reviewId: string,
  sellerId: string,
  sellerReply: string,
) {
  if (!ObjectId.isValid(reviewId)) {
    throw makeError(400, "Invalid review ID");
  }

  const review = await reviewsCol().findOne({ _id: new ObjectId(reviewId) });
  if (!review) {
    throw makeError(404, "Review not found");
  }

  if (String(review.sellerId) !== sellerId) {
    throw makeError(403, "Forbidden: you can only reply to your own product reviews");
  }

  const reply = sellerReply.trim();
  if (!reply) {
    throw makeError(400, "Reply message cannot be empty");
  }

  const repliedAt = new Date();
  await reviewsCol().updateOne(
    { _id: new ObjectId(reviewId) },
    { $set: { sellerReply: reply, repliedAt } },
  );

  return { ...review, sellerReply: reply, repliedAt };
}

export async function updateMyReview(
  reviewId: string,
  reviewerId: string,
  data: { rating: number; comment: string },
) {
  if (!ObjectId.isValid(reviewId)) {
    throw makeError(400, "Invalid review ID");
  }

  const review = await reviewsCol().findOne({ _id: new ObjectId(reviewId) });
  if (!review) {
    throw makeError(404, "Review not found");
  }

  if (String(review.reviewerId) !== reviewerId) {
    throw makeError(403, "Forbidden: you can only update your own review");
  }

  const updatedAt = new Date();
  const comment = data.comment.trim();
  await reviewsCol().updateOne(
    { _id: new ObjectId(reviewId) },
    { $set: { rating: data.rating, comment, updatedAt } },
  );

  return { ...review, rating: data.rating, comment, updatedAt };
}
