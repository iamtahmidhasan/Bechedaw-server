import { ObjectId, type Sort } from "mongodb";
import { db } from "../../config/db.js";

const listingsCol = () => db.collection("listings");
const categoriesCol = () => db.collection("categories");
const ordersCol = () => db.collection("orders");
const usersCol = () => db.collection("users");

export interface ListingQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: string;
  location?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function createListing(
  sellerId: string,
  data: {
    title: string;
    description: string;
    images: string[];
    price: number;
    stock?: number;
    categoryId: string;
    condition: "new" | "like-new" | "used" | "refurbished";
    location: string;
  },
) {
  const category = ObjectId.isValid(data.categoryId)
    ? await categoriesCol().findOne({ _id: new ObjectId(data.categoryId) })
    : null;

  if (!category) {
    const err = new Error("Selected category does not exist") as Error & {
      statusCode: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const doc = {
    title: data.title.trim(),
    description: data.description.trim(),
    images: data.images,
    price: data.price,
    stock: data.stock ?? 1,
    soldCount: 0,
    categoryId: data.categoryId,
    condition: data.condition,
    location: data.location.trim(),
    sellerId,
    status: "pending",
    isFeatured: false,
    views: 0,
    createdAt: now,
    updatedAt: now,
  };

  const result = await listingsCol().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getPublicListings(query: ListingQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {
    status: { $in: ["approved", "active", "sold"] },
  };

  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: "i" } },
      { description: { $regex: query.search, $options: "i" } },
    ];
  }

  if (query.category) {
    filter.categoryId = query.category;
  }

  if (query.condition) {
    filter.condition = query.condition;
  }

  if (query.location) {
    filter.location = { $regex: query.location, $options: "i" };
  }

  if (query.featured) {
    filter.isFeatured = true;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (query.minPrice !== undefined && !Number.isNaN(query.minPrice)) {
      priceFilter.$gte = query.minPrice;
    }
    if (query.maxPrice !== undefined && !Number.isNaN(query.maxPrice)) {
      priceFilter.$lte = query.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      filter.price = priceFilter;
    }
  }

  let sortOption: Sort = { createdAt: -1 };
  if (query.sort === "price_asc") sortOption = { price: 1 };
  else if (query.sort === "price_desc") sortOption = { price: -1 };
  else if (query.sort === "popular") sortOption = { views: -1 };

  const [listings, total] = await Promise.all([
    listingsCol().find(filter).sort(sortOption).skip(skip).limit(limit).toArray(),
    listingsCol().countDocuments(filter),
  ]);

  return {
    listings,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getListingById(id: string) {
  if (!ObjectId.isValid(id)) return null;

  const listing = await listingsCol().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $inc: { views: 1 } },
    { returnDocument: "after" },
  );

  if (!listing) return null;

  const [category, seller] = await Promise.all([
    ObjectId.isValid(String(listing.categoryId))
      ? categoriesCol().findOne({ _id: new ObjectId(String(listing.categoryId)) })
      : null,
    ObjectId.isValid(String(listing.sellerId))
      ? usersCol().findOne(
          { _id: new ObjectId(String(listing.sellerId)) },
          { projection: { name: 1, businessName: 1, profileImage: 1, sellerStatus: 1 } },
        )
      : null,
  ]);

  return {
    ...listing,
    category,
    seller,
  };
}

export async function getSellerListings(sellerId: string) {
  return listingsCol().find({ sellerId }).sort({ createdAt: -1 }).toArray();
}

export async function updateListing(
  id: string,
  userId: string,
  userRole: string,
  data: Record<string, unknown>,
) {
  if (!ObjectId.isValid(id)) return null;

  const listing = await listingsCol().findOne({ _id: new ObjectId(id) });
  if (!listing) return null;

  if (listing.sellerId !== userId && userRole !== "admin") {
    const err = new Error("Forbidden: you do not own this listing") as Error & {
      statusCode: number;
    };
    err.statusCode = 403;
    throw err;
  }

  return listingsCol().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function deleteListing(
  id: string,
  userId: string,
  userRole: string,
) {
  if (!ObjectId.isValid(id)) return null;

  const listing = await listingsCol().findOne({ _id: new ObjectId(id) });
  if (!listing) return null;

  if (listing.sellerId !== userId && userRole !== "admin") {
    const err = new Error("Forbidden: you do not own this listing") as Error & {
      statusCode: number;
    };
    err.statusCode = 403;
    throw err;
  }

  // Keep historical order references intact if orders exist for this listing
  const existingOrders = await ordersCol().countDocuments({ listingId: id });
  if (existingOrders > 0) {
    await listingsCol().updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "archived", updatedAt: new Date() } },
    );
    return { archived: true };
  }

  await listingsCol().deleteOne({ _id: new ObjectId(id) });
  return { deleted: true };
}

export async function getAllListingsAdmin(
  status?: string,
  search?: string,
  page = 1,
  limit = 20,
) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
    ];
  }

  const [listings, total] = await Promise.all([
    listingsCol()
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
    listingsCol().countDocuments(filter),
  ]);

  return {
    listings,
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function updateListingStatus(id: string, status: string) {
  if (!ObjectId.isValid(id)) return null;
  return listingsCol().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function toggleFeatureListing(id: string, isFeatured: boolean) {
  if (!ObjectId.isValid(id)) return null;
  return listingsCol().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { isFeatured, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
