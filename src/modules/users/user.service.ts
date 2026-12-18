import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const usersCol = () => db.collection("users");

export async function getUserById(userId: string) {
  return usersCol().findOne(
    { _id: new ObjectId(userId) },
    { projection: { password: 0 } },
  );
}

export async function updateUserProfile(
  userId: string,
  data: Record<string, unknown>,
) {
  return usersCol().findOneAndUpdate(
    { _id: new ObjectId(userId) },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after", projection: { password: 0 } },
  );
}

export async function getAllUsers(search?: string, role?: string) {
  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  return usersCol()
    .find(filter, { projection: { password: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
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
