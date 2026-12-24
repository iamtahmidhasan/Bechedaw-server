import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const ordersCol = () => db.collection("orders");
const listingsCol = () => db.collection("listings");
const usersCol = () => db.collection("users");
const paymentsCol = () => db.collection("payments");
const reviewsCol = () => db.collection("reviews");

function makeError(statusCode: number, message: string) {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

export async function createOrder(
  buyerId: string,
  listingId: string,
  shippingAddress: string,
) {
  if (!ObjectId.isValid(listingId)) {
    throw makeError(400, "Invalid listing ID");
  }

  const listing = await listingsCol().findOne({ _id: new ObjectId(listingId) });
  if (!listing) {
    throw makeError(404, "Listing not found");
  }

  if (!["approved", "active"].includes(String(listing.status))) {
    throw makeError(400, "This listing is not available for purchase");
  }

  if (typeof listing.stock === "number" && listing.stock <= 0) {
    throw makeError(400, "This product is out of stock");
  }

  if (String(listing.sellerId) === buyerId) {
    throw makeError(400, "You cannot purchase your own listing");
  }

  const now = new Date();
  const doc = {
    buyerId,
    sellerId: String(listing.sellerId),
    listingId,
    listingTitle: String(listing.title),
    listingImage:
      Array.isArray(listing.images) && listing.images[0]
        ? String(listing.images[0])
        : "",
    amount: Number(listing.price), // Always use database price, never trust frontend
    status: "pending",
    paymentStatus: "unpaid",
    shippingAddress: shippingAddress.trim(),
    createdAt: now,
    updatedAt: now,
  };

  const result = await ordersCol().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

async function attachListingImages(orders: Record<string, unknown>[]) {
  const missingIds = Array.from(
    new Set(
      orders
        .filter((o) => !o.listingImage && ObjectId.isValid(String(o.listingId)))
        .map((o) => String(o.listingId)),
    ),
  );
  if (missingIds.length === 0) return orders;

  const listings = await listingsCol()
    .find(
      { _id: { $in: missingIds.map((id) => new ObjectId(id)) } },
      { projection: { images: 1 } },
    )
    .toArray();
  const imgMap = new Map(
    listings.map((l) => [
      l._id.toString(),
      Array.isArray(l.images) && l.images[0] ? String(l.images[0]) : "",
    ]),
  );

  return orders.map((o) => ({
    ...o,
    listingImage: o.listingImage || imgMap.get(String(o.listingId)) || "",
  }));
}

export async function getOrdersByBuyer(buyerId: string) {
  const orders = await ordersCol()
    .find({ buyerId })
    .sort({ createdAt: -1 })
    .toArray();
  return attachListingImages(orders);
}

export async function getOrdersBySeller(sellerId: string) {
  const orders = await ordersCol()
    .find({ sellerId })
    .sort({ createdAt: -1 })
    .toArray();
  return attachListingImages(orders);
}

export async function getOrderById(
  orderId: string,
  userId: string,
  userRole: string,
) {
  if (!ObjectId.isValid(orderId)) return null;

  const order = await ordersCol().findOne({ _id: new ObjectId(orderId) });
  if (!order) return null;

  if (
    userRole !== "admin" &&
    String(order.buyerId) !== userId &&
    String(order.sellerId) !== userId
  ) {
    throw makeError(403, "Forbidden: you cannot view this order");
  }

  const [listing, buyer, seller, payment, review] = await Promise.all([
    ObjectId.isValid(String(order.listingId))
      ? listingsCol().findOne(
          { _id: new ObjectId(String(order.listingId)) },
          { projection: { title: 1, price: 1, images: 1, condition: 1, location: 1 } },
        )
      : null,
    ObjectId.isValid(String(order.buyerId))
      ? usersCol().findOne(
          { _id: new ObjectId(String(order.buyerId)) },
          { projection: { name: 1, email: 1, phone: 1, profileImage: 1, address: 1 } },
        )
      : null,
    ObjectId.isValid(String(order.sellerId))
      ? usersCol().findOne(
          { _id: new ObjectId(String(order.sellerId)) },
          { projection: { name: 1, email: 1, phone: 1, businessName: 1, profileImage: 1 } },
        )
      : null,
    paymentsCol().findOne({ orderId }),
    reviewsCol().findOne({ orderId }),
  ]);

  return {
    ...order,
    listing,
    buyer,
    seller,
    payment,
    review,
  };
}

export async function updateOrderStatus(
  orderId: string,
  userId: string,
  userRole: string,
  newStatus: string,
) {
  if (!ObjectId.isValid(orderId)) return null;

  const order = await ordersCol().findOne({ _id: new ObjectId(orderId) });
  if (!order) return null;

  const isBuyer = String(order.buyerId) === userId;
  const isSeller = String(order.sellerId) === userId;
  const isAdmin = userRole === "admin";

  if (!isBuyer && !isSeller && !isAdmin) {
    throw makeError(403, "Forbidden: you cannot update this order");
  }

  if (isSeller && !isAdmin) {
    if (!["shipped", "delivered"].includes(newStatus)) {
      throw makeError(403, "Seller can only mark orders as shipped or delivered");
    }
    if (order.paymentStatus !== "paid") {
      throw makeError(400, "Cannot ship an unpaid order");
    }
  }

  if (isBuyer && !isAdmin) {
    if (newStatus === "delivered" && order.status !== "shipped") {
      throw makeError(400, "Order must be shipped before marking as delivered");
    }
    if (newStatus === "cancelled" && order.paymentStatus === "paid") {
      throw makeError(400, "Paid orders require admin refund/cancellation");
    }
    if (!["delivered", "cancelled"].includes(newStatus)) {
      throw makeError(403, "Buyer can only mark delivered or cancel unpaid order");
    }
  }

  return ordersCol().findOneAndUpdate(
    { _id: new ObjectId(orderId) },
    { $set: { status: newStatus, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function getAllOrdersAdmin(
  status?: string,
  paymentStatus?: string,
) {
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  const orders = await ordersCol().find(filter).sort({ createdAt: -1 }).toArray();
  return attachListingImages(orders);
}
