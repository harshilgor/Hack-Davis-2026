import { NextRequest, NextResponse } from "next/server";
import * as planningService from "@/lib/services/planning.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";
import { generateCorrelationId } from "@/lib/utils/correlation-id";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const correlationId = generateCorrelationId();
    const plan = await planningService.generatePlan(projectId, correlationId);
    return NextResponse.json({ plan });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const plan = planningService.getLatestPlan(projectId);
    return NextResponse.json({ plan: plan ?? null });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
