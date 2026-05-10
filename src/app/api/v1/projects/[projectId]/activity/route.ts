import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/db/store";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);
    const events = store.getAuditEvents(projectId, limit);
    return NextResponse.json({ events });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
