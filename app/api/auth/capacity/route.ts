import { NextResponse } from "next/server";
import { getSyncCapacity } from "@/lib/dal/quota";

export const dynamic = "force-dynamic";

export async function GET() {
  const capacity = await getSyncCapacity();

  return NextResponse.json(capacity, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
    },
  });
}
