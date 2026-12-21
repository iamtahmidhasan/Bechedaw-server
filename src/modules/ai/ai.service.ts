import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText } from "ai";
import { db } from "../../config/db.js";
import { env } from "../../config/env.js";

const listingsCol = () => db.collection("listings");
const categoriesCol = () => db.collection("categories");
const chatHistoryCol = () => db.collection("chatHistory");

interface ChatUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export async function askBechedawAssistant(message: string, user?: ChatUser) {
  if (!env.openrouterApiKey) {
    const err = new Error(
      "AI assistant is not configured yet (missing OPENROUTER_API_KEY)",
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
            images: 1,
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
    title: String(l.title || ""),
    price: Number(l.price || 0),
    condition: String(l.condition || ""),
    location: String(l.location || ""),
    category: categoryMap.get(String(l.categoryId)) || "General",
  }));

  const imageMap = new Map(
    listings.map((l) => [
      l._id.toString(),
      Array.isArray(l.images) && l.images[0] ? String(l.images[0]) : "",
    ]),
  );

  const systemInstruction = `
You are "Bechedaw Assistant", the official AI shopping assistant for Bechedaw.com (a community buy & sell marketplace for pre-owned goods in Bangladesh).

STRICT RULES:
1. ONLY recommend products that exist in the LIVE LISTINGS JSON below. NEVER invent listings, prices, locations, or availability.
2. Give a short, friendly reply in clean Markdown. Since the UI renders product cards for the listings you recommend, keep product descriptions brief and include each recommended product's exact ID or exact title so the UI can match and display its card.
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

  const openrouter = createOpenRouter({ apiKey: env.openrouterApiKey });

  const { text } = await generateText({
    model: openrouter(env.openrouterModel),
    system: systemInstruction,
    prompt: message,
    maxOutputTokens: 512,
  });

  const replyText =
    text ||
    "Sorry, I could not generate a response right now. Please try again.";
  const lowerReply = replyText.toLowerCase();

  const suggestedListings = safeListings
    .filter(
      (item) =>
        lowerReply.includes(item.id.toLowerCase()) ||
        (item.title.length >= 4 &&
          lowerReply.includes(item.title.toLowerCase())),
    )
    .slice(0, 5)
    .map((item) => ({
      ...item,
      image: imageMap.get(item.id) || "",
    }));

  await chatHistoryCol().insertOne({
    user: user
      ? { id: user.id, name: user.name, email: user.email, role: user.role }
      : null,
    message,
    reply: replyText,
    suggestedListings: suggestedListings.map((l) => ({
      id: l.id,
      title: l.title,
      price: l.price,
    })),
    createdAt: new Date(),
  });

  return {
    reply: replyText,
    suggestedListings,
  };
}

export async function getChatHistory() {
  return chatHistoryCol().find().sort({ createdAt: -1 }).limit(100).toArray();
}
