import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const categoriesCol = () => db.collection("categories");
const listingsCol = () => db.collection("listings");

export async function getCategories(includeInactive = false) {
  const filter = includeInactive ? {} : { isActive: true };
  return categoriesCol().find(filter).sort({ name: 1 }).toArray();
}

export async function createCategory(data: {
  name: string;
  description: string;
  image: string;
  isActive?: boolean;
}) {
  const existing = await categoriesCol().findOne({
    name: { $regex: `^${data.name.trim()}$`, $options: "i" },
  });

  if (existing) {
    const err = new Error("Category already exists") as Error & { statusCode: number };
    err.statusCode = 409;
    throw err;
  }

  const doc = {
    name: data.name.trim(),
    description: data.description.trim(),
    image: data.image,
    isActive: data.isActive ?? true,
    createdAt: new Date(),
  };

  const result = await categoriesCol().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateCategory(
  id: string,
  data: Record<string, unknown>,
) {
  return categoriesCol().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: data },
    { returnDocument: "after" },
  );
}

export async function deleteCategory(id: string) {
  const linkedListings = await listingsCol().countDocuments({ categoryId: id });
  if (linkedListings > 0) {
    const err = new Error(
      "Cannot delete category with existing listings",
    ) as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }

  return categoriesCol().findOneAndDelete({ _id: new ObjectId(id) });
}
