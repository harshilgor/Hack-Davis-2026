import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/db/store";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const artifacts = store.getProjectArtifacts(projectId);
    return NextResponse.json({ artifacts });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
