import { NextRequest, NextResponse } from "next/server";
import * as fileIngestionService from "@/lib/services/file-ingestion.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const registered = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const asset = fileIngestionService.registerFile({
        projectId,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        buffer,
      });
      registered.push(asset);
    }

    return NextResponse.json({
      files: registered,
      count: registered.length,
    }, { status: 201 });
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
    const files = fileIngestionService.getProjectFiles(projectId);
    return NextResponse.json({ files });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
