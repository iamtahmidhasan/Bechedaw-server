import { GoogleGenAI } from "@google/genai";
import { db } from "../../config/db.js";
import { env } from "../../config/env.js";

const listingsCol = () => db.collection("listings");
const categoriesCol = () => db.collection("categories");

export async function askBechedawAssistant(message: string) {
  if (!env.geminiApiKey) {
    const err = new Error(
      "AI assistant is not configured yet (missing GEMINI_API_KEY)",
    ) as Error & { statusCode: number };
    err.statusCode = 503;
    throw err;
  }

  // Fetch only safe, public marketplace data
  const [listings, categories] = await Promise.all([
    listingsCol()
      .find(
        { status: { $in: ["approved", "active"] } },
        {
          projection: {
            title: 1,
            price: 1,
            condition: 1,
            location: 1,
            categoryId: 1,
          },
        },
      )
      .sort({ createdAt: -1 })
      .limit(40)
      .toArray(),
    categoriesCol()
      .find({ isActive: true }, { projection: { name: 1, description: 1 } })
      .toArray(),
  ]);

  const categoryMap = new Map(
    categories.map((c) => [c._id.toString(), String(c.name)]),
  );

  const safeListings = listings.map((l) => ({
    id: l._id.toString(),
    title: l.title,
    price: l.price,
    condition: l.condition,
    location: l.location,
    category: categoryMap.get(String(l.categoryId)) || "General",
  }));

  const systemInstruction = `
You are "Bechedaw Assistant", the official AI shopping assistant for Bechedaw.com (a community buy & sell marketplace for pre-owned goods in Bangladesh).

STRICT RULES:
1. ONLY recommend products that exist in the LIVE LISTINGS JSON below. NEVER invent listings, prices, locations, or availability.
2. When recommending a listing, include its exact title, price (in BDT), condition, location, and ID so the user can find it easily.
3. If no matching listing exists in the live data, honestly say none are currently available and suggest checking related categories.
4. Answer general questions about Bechedaw.com:
   - Buying: Browse listings, click Buy Now, pay securely via Stripe.
   - Selling: Register as Seller (or apply via "Become a Seller"), wait for Admin approval, then create listings (which also require Admin approval before going live).
   - Reviews: Buyers can leave a 1-5 star review once an order is marked as delivered.
5. Keep answers concise, helpful, and friendly.

ACTIVE CATEGORIES:
${JSON.stringify(categories.map((c) => c.name))}

LIVE APPROVED LISTINGS:
${JSON.stringify(safeListings)}
`;

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: message,
    config: {
      systemInstruction,
    },
  });

  return {
    reply:
      response.text ||
      "Sorry, I could not generate a response right now. Please try again.",
    suggestedListings: safeListings.slice(0, 5),
  };
}
