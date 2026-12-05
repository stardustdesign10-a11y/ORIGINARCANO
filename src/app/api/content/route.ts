import { NextResponse } from "next/server";
import { getContent } from "@/lib/content";

export async function GET() {
  try {
    const data = await getContent();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json({}, { status: 200 });
  }
}
