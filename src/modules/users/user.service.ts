import { ObjectId } from "mongodb";
import { collections } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";

function buildUserIdFilter(id: string) {
  return ObjectId.isValid(id)
    ? { $or: [{ _id: new ObjectId(id) }, { id }] }
    : { id };
}

export async function getMe(userId: string) {
  const user = await collections
    .users()
    .findOne(buildUserIdFilter(userId), { projection: { password: 0 } });

  if (!user) {
    throw new AppError(404, "User not found");
  }
  return user;
}

export async function updateMe(
  userId: string,
  role: string,
  payload: Record<string, unknown>,
) {
  const allowedFields: Record<string, unknown> = {
    updatedAt: new Date(),
  };

  for (const key of ["name", "profileImage", "phone", "address"]) {
    if (payload[key] !== undefined) {
      allowedFields[key] = payload[key];
    }
  }

  if (role === "seller") {
    for (const key of ["businessName", "businessDescription"]) {
      if (payload[key] !== undefined) {
        allowedFields[key] = payload[key];
      }
    }
  }

  const result = await collections
    .users()
    .findOneAndUpdate(
      buildUserIdFilter(userId),
      { $set: allowedFields },
      { returnDocument: "after", projection: { password: 0 } },
    );

  if (!result) {
    throw new AppError(404, "User not found");
  }
  return result;
}

export async function toggleWishlist(userId: string, listingId: string) {
  if (!ObjectId.isValid(listingId)) {
    throw new AppError(400, "Invalid listing ID");
  }

  const user = await collections.users().findOne(buildUserIdFilter(userId));
  if (!user) {
    throw new AppError(404, "User not found");
  }

  const currentWishlist = Array.isArray(user.wishlist)
    ? (user.wishlist as string[])
    : [];
  const exists = currentWishlist.includes(listingId);

  const updateOp = exists
    ? { $pull: { wishlist: listingId }, $set: { updatedAt: new Date() } }
    : { $addToSet: { wishlist: listingId }, $set: { updatedAt: new Date() } };

  const updated = await collections
    .users()
    .findOneAndUpdate(buildUserIdFilter(userId), updateOp as never, {
      returnDocument: "after",
      projection: { password: 0 },
    });

  return {
    added: !exists,
    wishlist: (updated?.wishlist as string[]) || [],
  };
}

export async function listUsers(query: {
  search?: string;
  role?: string;
  sellerStatus?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (query.role) {
    filter.role = query.role;
  }
  if (query.sellerStatus) {
    filter.sellerStatus = query.sellerStatus;
  }
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: "i" } },
      { email: { $regex: query.search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    collections
      .users()
      .find(filter, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collections.users().countDocuments(filter),
  ]);

  return {
    users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function setUserBanStatus(
  targetUserId: string,
  adminUserId: string,
  isBanned: boolean,
) {
  if (targetUserId === adminUserId) {
    throw new AppError(400, "Admin cannot ban their own account");
  }

  const updated = await collections
    .users()
    .findOneAndUpdate(
      buildUserIdFilter(targetUserId),
      { $set: { isBanned, updatedAt: new Date() } },
      { returnDocument: "after", projection: { password: 0 } },
    );

  if (!updated) {
    throw new AppError(404, "User not found");
  }
  return updated;
}

export async function promoteUserToSeller(targetUserId: string) {
  const updated = await collections
    .users()
    .findOneAndUpdate(
      buildUserIdFilter(targetUserId),
      {
        $set: {
          role: "seller",
          sellerStatus: "approved",
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after", projection: { password: 0 } },
    );

  if (!updated) {
    throw new AppError(404, "User not found");
  }
  return updated;
}

export async function updateSellerStatus(
  targetUserId: string,
  sellerStatus: "pending" | "approved" | "rejected",
) {
  const updated = await collections
    .users()
    .findOneAndUpdate(
      buildUserIdFilter(targetUserId),
      {
        $set: {
          role: "seller",
          sellerStatus,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after", projection: { password: 0 } },
    );

  if (!updated) {
    throw new AppError(404, "Seller not found");
  }
  return updated;
}
