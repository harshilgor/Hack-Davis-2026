import { NextRequest, NextResponse } from "next/server";
import * as projectService from "@/lib/services/project.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const state = projectService.getProjectState(projectId);
    return NextResponse.json({ project: state });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
