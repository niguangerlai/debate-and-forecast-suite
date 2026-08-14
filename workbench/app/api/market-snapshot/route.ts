import { NextResponse } from "next/server";
import { collectMarketSnapshot } from "@/lib/market-snapshot";

export const runtime = "edge";

export async function GET() {
  const snapshot = await collectMarketSnapshot();
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}
