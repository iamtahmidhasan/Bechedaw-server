import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const appsCol = () => db.collection("sellerApplications");
const usersCol = () => db.collection("users");

export async function applyForSeller(
  userId: string,
  data: { businessName: string; businessDescription: string; nidOrDocument: string },
) {
  const existingPending = await appsCol().findOne({
    userId,
    status: "pending",
  });

  if (existingPending) {
    const err = new Error("You already have a pending seller application") as Error & {
      statusCode: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const doc = {
    userId,
    businessName: data.businessName.trim(),
    businessDescription: data.businessDescription.trim(),
    nidOrDocument: data.nidOrDocument.trim(),
    status: "pending" as const,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date(),
  };

  const result = await appsCol().insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getMyApplication(userId: string) {
  return appsCol().findOne({ userId }, { sort: { createdAt: -1 } });
}

export async function getAllApplications(status?: string) {
  const filter = status ? { status } : {};
  return appsCol().find(filter).sort({ createdAt: -1 }).toArray();
}

export async function reviewApplication(
  appId: string,
  adminId: string,
  status: "approved" | "rejected",
) {
  const app = await appsCol().findOne({ _id: new ObjectId(appId) });
  if (!app) {
    return null;
  }

  const updatedApp = await appsCol().findOneAndUpdate(
    { _id: new ObjectId(appId) },
    {
      $set: {
        status,
        reviewedBy: adminId,
        reviewedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (status === "approved") {
    await usersCol().updateOne(
      { _id: new ObjectId(String(app.userId)) },
      {
        $set: {
          role: "seller",
          sellerStatus: "approved",
          businessName: app.businessName,
          businessDescription: app.businessDescription,
          updatedAt: new Date(),
        },
      },
    );
  } else {
    await usersCol().updateOne(
      { _id: new ObjectId(String(app.userId)), role: "seller" },
      {
        $set: {
          sellerStatus: "rejected",
          updatedAt: new Date(),
        },
      },
    );
  }

  return updatedApp;
}
