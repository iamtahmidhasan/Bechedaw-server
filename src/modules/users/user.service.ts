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
