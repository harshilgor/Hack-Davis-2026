import { NextRequest, NextResponse } from "next/server";
import * as extractionService from "@/lib/services/extraction.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";
import { generateCorrelationId } from "@/lib/utils/correlation-id";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const correlationId = generateCorrelationId();
    const body = await req.json().catch(() => ({}));
    const fileId = (body as { fileId?: string }).fileId;

    let facts;
    if (fileId) {
      facts = await extractionService.extractFromFile(projectId, fileId, correlationId);
    } else {
      facts = await extractionService.extractAllFiles(projectId, correlationId);
    }

    return NextResponse.json({
      facts,
      count: facts.length,
    });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
