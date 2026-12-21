import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

const usersCol = () => db.collection("users");
const listingsCol = () => db.collection("listings");
const ordersCol = () => db.collection("orders");
const reviewsCol = () => db.collection("reviews");
const sellerAppsCol = () => db.collection("sellerApplications");

export async function getUserAnalytics(userId: string) {
  const [orderStats, user, recentOrders, recentReviews] = await Promise.all([
    ordersCol()
      .aggregate([
        { $match: { buyerId: userId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalSpent: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ])
      .toArray(),
    usersCol().findOne(
      { _id: new ObjectId(userId) },
      { projection: { wishlist: 1 } },
    ),
    ordersCol().find({ buyerId: userId }).sort({ createdAt: -1 }).limit(5).toArray(),
    reviewsCol().find({ reviewerId: userId }).sort({ createdAt: -1 }).limit(5).toArray(),
  ]);

  const stats = orderStats[0] || { totalOrders: 0, totalSpent: 0 };
  const wishlistCount = Array.isArray(user?.wishlist) ? user.wishlist.length : 0;

  return {
    totalOrders: stats.totalOrders,
    totalSpent: stats.totalSpent,
    wishlistCount,
    recentOrders,
    recentReviews,
  };
}

export async function getSellerAnalytics(sellerId: string) {
  const [listingStats, orderStats, monthlyRevenue, recentOrders] =
    await Promise.all([
      listingsCol()
        .aggregate([
          { $match: { sellerId } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray(),
      ordersCol()
        .aggregate([
          { $match: { sellerId } },
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalRevenue: {
                $sum: {
                  $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
                },
              },
              pendingShipments: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ["$paymentStatus", "paid"] },
                        { $eq: ["$status", "confirmed"] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ])
        .toArray(),
      ordersCol()
        .aggregate([
          { $match: { sellerId, paymentStatus: "paid" } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              revenue: { $sum: "$amount" },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, month: "$_id", revenue: 1, orders: 1 } },
        ])
        .toArray(),
      ordersCol().find({ sellerId }).sort({ createdAt: -1 }).limit(5).toArray(),
    ]);

  const listingCounts = { active: 0, approved: 0, pending: 0, sold: 0, total: 0 };
  for (const item of listingStats) {
    const key = String(item._id) as keyof typeof listingCounts;
    if (key in listingCounts) {
      listingCounts[key] = Number(item.count);
    }
    listingCounts.total += Number(item.count);
  }

  const ord = orderStats[0] || {
    totalOrders: 0,
    totalRevenue: 0,
    pendingShipments: 0,
  };

  return {
    listings: {
      active: listingCounts.active + listingCounts.approved,
      pending: listingCounts.pending,
      sold: listingCounts.sold,
      total: listingCounts.total,
    },
    totalOrders: ord.totalOrders,
    totalRevenue: ord.totalRevenue,
    pendingShipments: ord.pendingShipments,
    monthlyRevenue,
    recentOrders,
  };
}

export async function getAdminAnalytics() {
  const [
    userStats,
    listingStats,
    orderStats,
    monthlyOrders,
    monthlyListings,
    popularCategories,
    sellerAppStats,
  ] = await Promise.all([
    usersCol()
      .aggregate([
        {
          $group: {
            _id: { role: "$role", sellerStatus: "$sellerStatus" },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    listingsCol()
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray(),
    ordersCol()
      .aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
      ])
      .toArray(),
    ordersCol()
      .aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, month: "$_id", orders: 1, revenue: 1 } },
      ])
      .toArray(),
    listingsCol()
      .aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            listings: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, month: "$_id", listings: 1 } },
      ])
      .toArray(),
    listingsCol()
      .aggregate([
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $addFields: {
            catObjId: {
              $convert: { input: "$_id", to: "objectId", onError: null, onNull: null },
            },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "catObjId",
            foreignField: "_id",
            as: "category",
          },
        },
        {
          $project: {
            _id: 0,
            categoryId: "$_id",
            name: { $ifNull: [{ $arrayElemAt: ["$category.name", 0] }, "Other"] },
            count: 1,
          },
        },
      ])
      .toArray(),
    sellerAppsCol()
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray(),
  ]);

  let totalUsers = 0;
  let totalSellers = 0;
  let pendingSellers = 0;
  let approvedSellers = 0;

  for (const row of userStats) {
    const count = Number(row.count);
    if (row._id.role === "user") totalUsers += count;
    if (row._id.role === "seller") {
      totalSellers += count;
      if (row._id.sellerStatus === "pending") pendingSellers += count;
      if (row._id.sellerStatus === "approved") approvedSellers += count;
    }
  }

  const listingsSummary = { active: 0, pending: 0, sold: 0, total: 0 };
  for (const row of listingStats) {
    const count = Number(row.count);
    if (row._id === "active" || row._id === "approved") {
      listingsSummary.active += count;
    } else if (row._id === "pending") {
      listingsSummary.pending += count;
    } else if (row._id === "sold") {
      listingsSummary.sold += count;
    }
    listingsSummary.total += count;
  }

  const orderSummary = orderStats[0] || { totalOrders: 0, totalRevenue: 0 };

  return {
    totalUsers,
    totalSellers,
    pendingSellers,
    approvedSellers,
    listings: listingsSummary,
    totalOrders: orderSummary.totalOrders,
    totalRevenue: orderSummary.totalRevenue,
    monthlyOrders,
    monthlyListings,
    popularCategories,
    sellerApplications: sellerAppStats.map((s) => ({
      status: s._id,
      count: s.count,
    })),
  };
}
