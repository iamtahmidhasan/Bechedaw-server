import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const usersCol = () => db.collection("users");

export async function getUserById(userId: string) {
  if (!ObjectId.isValid(userId)) return null;
  return usersCol().findOne(
    { _id: new ObjectId(userId) },
    { projection: { password: 0 } },
  );
}

export async function updateUserProfile(
  userId: string,
  data: Record<string, unknown>,
) {
  if (!ObjectId.isValid(userId)) return null;
  return usersCol().findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after", projection: { password: 0 } },
  );
}

export async function getAllUsers(
  search?: string,
  role?: string,
  sellerStatus?: string,
) {
  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (sellerStatus) filter.sellerStatus = sellerStatus;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { businessName: { $regex: search, $options: "i" } },
    ];
  }

  const [users, listingCounts] = await Promise.all([
    usersCol()
      .find(filter, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection("listings")
      .aggregate([{ $group: { _id: "$sellerId", count: { $sum: 1 } } }])
      .toArray(),
  ]);

  const countMap = new Map(
    listingCounts.map((item) => [String(item._id), Number(item.count)]),
  );

  return users.map((u) => ({
    ...u,
    listingsCount: countMap.get(u._id.toString()) ?? 0,
  }));
}

export async function updateUserBan(userId: string, isBanned: boolean) {
  return usersCol().findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { isBanned, updatedAt: new Date() } },
    { returnDocument: "after", projection: { password: 0 } },
  );
}

export async function promoteToSeller(userId: string) {
  return usersCol().findOneAndUpdate(
    { _id: new ObjectId(userId) },
    {
      $set: {
        role: "seller",
        sellerStatus: "approved",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after", projection: { password: 0 } },
  );
}

export async function toggleWishlist(userId: string, listingId: string) {
  if (!ObjectId.isValid(userId) || !ObjectId.isValid(listingId)) {
    return null;
  }

  const user = await usersCol().findOne({ _id: new ObjectId(userId) });
  if (!user) return null;

  const list = Array.isArray(user.wishlist) ? (user.wishlist as string[]) : [];
  const exists = list.includes(listingId);

  const updateOp = exists
    ? { $pull: { wishlist: listingId }, $set: { updatedAt: new Date() } }
    : { $addToSet: { wishlist: listingId }, $set: { updatedAt: new Date() } };

  const updated = await usersCol().findOneAndUpdate(
    { _id: new ObjectId(userId) },
    updateOp as never,
    { returnDocument: "after", projection: { password: 0 } },
  );

  return {
    added: !exists,
    wishlist: (updated?.wishlist as string[]) || [],
  };
}

export async function getWishlistListings(userId: string) {
  if (!ObjectId.isValid(userId)) return [];
  const user = await usersCol().findOne({ _id: new ObjectId(userId) });
  const ids = Array.isArray(user?.wishlist)
    ? (user.wishlist as string[]).filter((id) => ObjectId.isValid(id))
    : [];

  if (ids.length === 0) return [];

  return db
    .collection("listings")
    .find({ _id: { $in: ids.map((id) => new ObjectId(id)) } })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getUserActivity(userId: string) {
  const [orders, payments, reviews, listings] = await Promise.all([
    db
      .collection("orders")
      .find({ $or: [{ buyerId: userId }, { sellerId: userId }] })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection("payments")
      .find({ $or: [{ buyerId: userId }, { sellerId: userId }] })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection("reviews")
      .find({ $or: [{ reviewerId: userId }, { sellerId: userId }] })
      .sort({ createdAt: -1 })
      .toArray(),
    db
      .collection("listings")
      .find({ sellerId: userId })
      .sort({ createdAt: -1 })
      .toArray(),
  ]);

  return { orders, payments, reviews, listings };
}

export async function getPublicSellers() {
  const sellers = await db
    .collection("users")
    .find(
      { role: "seller", sellerStatus: "approved", isBanned: { $ne: true } },
      {
        projection: {
          name: 1,
          businessName: 1,
          businessDescription: 1,
          profileImage: 1,
          address: 1,
          createdAt: 1,
        },
      },
    )
    .sort({ createdAt: -1 })
    .toArray();

  const [listingCounts, ratingStats] = await Promise.all([
    db
      .collection("listings")
      .aggregate([
        { $match: { status: { $in: ["approved", "active"] } } },
        { $group: { _id: "$sellerId", count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection("reviews")
      .aggregate([
        {
          $group: {
            _id: "$sellerId",
            avgRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  const countMap = new Map(listingCounts.map((c) => [String(c._id), c.count]));
  const ratingMap = new Map(
    ratingStats.map((r) => [
      String(r._id),
      {
        avgRating: Number((r.avgRating || 0).toFixed(1)),
        totalReviews: r.totalReviews || 0,
      },
    ]),
  );

  return sellers.map((s) => {
    const id = s._id.toString();
    const stats = ratingMap.get(id) || { avgRating: 0, totalReviews: 0 };
    return {
      ...s,
      listingCount: countMap.get(id) || 0,
      avgRating: stats.avgRating,
      totalReviews: stats.totalReviews,
    };
  });
}

export async function getPublicSellerProfile(sellerId: string) {
  if (!ObjectId.isValid(sellerId)) return null;

  const seller = await db.collection("users").findOne(
    {
      _id: new ObjectId(sellerId),
      role: "seller",
      sellerStatus: "approved",
      isBanned: { $ne: true },
    },
    {
      projection: {
        name: 1,
        businessName: 1,
        businessDescription: 1,
        profileImage: 1,
        address: 1,
        createdAt: 1,
      },
    },
  );

  if (!seller) return null;

  const listings = await db
    .collection("listings")
    .find({ sellerId, status: { $in: ["approved", "active"] } })
    .sort({ createdAt: -1 })
    .toArray();

  return { seller, listings };
}
