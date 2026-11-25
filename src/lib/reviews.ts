/**
 * Visitor reviews — stored as one JSON document ("reviews") through the shared
 * storage adapter: Cloudflare D1 in production, data/reviews.json locally.
 */
import { getStore } from "@/lib/storage";

export type Review = {
  id: string;
  name: string;
  rating: number;
  message: string;
  createdAt: string;
};

export async function readReviews(): Promise<Review[]> {
  try {
    const parsed = (await (await getStore()).readDoc("reviews")) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is Review =>
        r && typeof r.id === "string" && typeof r.name === "string" &&
        typeof r.rating === "number" && typeof r.message === "string" &&
        typeof r.createdAt === "string",
    );
  } catch {
    return [];
  }
}

async function writeReviews(list: Review[]): Promise<void> {
  await (await getStore()).writeDoc("reviews", list);
}

/** Strip HTML tags and control characters; keep plain text only. */
export function cleanText(value: string, max: number): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export async function addReview(name: string, rating: number, message: string): Promise<Review> {
  const review: Review = {
    id: `r${Date.now().toString(36)}`,
    name: cleanText(name, 80),
    rating,
    message: cleanText(message, 500),
    createdAt: new Date().toISOString(),
  };
  const list = await readReviews();
  list.unshift(review);
  await writeReviews(list);
  return review;
}

export async function deleteReview(id: string): Promise<boolean> {
  const list = await readReviews();
  if (!list.some((r) => r.id === id)) return false;
  await writeReviews(list.filter((r) => r.id !== id));
  return true;
}
