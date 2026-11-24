import { NextResponse } from "next/server";
import { readBoard } from "@/lib/board";

export const dynamic = "force-dynamic";

/** Legacy read-only counts. Reacting now goes through /api/react (one per visitor). */
export async function GET() {
  const board = await readBoard();
  return NextResponse.json(board.counts);
}

export async function POST() {
  return NextResponse.json({ error: "Moved to /api/react" }, { status: 410 });
}
