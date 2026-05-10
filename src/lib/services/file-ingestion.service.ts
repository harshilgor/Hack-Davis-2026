import { store } from "../db/store";
import { FileAsset } from "../models/schemas";
import { FileRole, FileStatus, AuditAction } from "../models/enums";
import { generateFileId, generateCorrelationId } from "../utils/correlation-id";
import { callGeminiStructured } from "../gemini/client";
import {
  buildFileClassificationPrompt,
  FileClassificationOutputSchema,
  PROMPT_VERSION as FILE_CLASS_PROMPT_VERSION,
} from "../gemini/prompts/file-classification";
import { createLogger } from "../utils/logger";
import { config } from "../config";

const log = createLogger("file-ingestion-service");

const fileBufferCache = new Map<string, Buffer>();

export function getFileBuffer(fileId: string): Buffer | undefined {
  return fileBufferCache.get(fileId);
}

function classifyByExtension(fileName: string): FileRole {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const map: Record<string, FileRole> = {
    raw: FileRole.PSSE_INPUT,
    sav: FileRole.PSSE_INPUT,
    dymac: FileRole.DYNAMIC_MODEL,
    dyr: FileRole.DYNAMIC_MODEL,
    dxf: FileRole.ONE_LINE_DIAGRAM,
    ifc: FileRole.SITE_PLAN,
    csv: FileRole.EQUIPMENT_SCHEDULE,
  };
  return map[ext] ?? FileRole.UNKNOWN;
}

function detectMimeType(fileName: string, providedMime: string): string {
  if (providedMime && providedMime !== "application/octet-stream") return providedMime;
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const mimeMap: Record<string, string> = {
    pdf: "application/pdf",
    csv: "text/csv",
    dxf: "application/dxf",
    ifc: "application/x-step",
    raw: "text/plain",
    sav: "application/octet-stream",
    dymac: "text/plain",
    dyr: "text/plain",
    txt: "text/plain",
    json: "application/json",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    svg: "image/svg+xml",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  return mimeMap[ext] ?? "application/octet-stream";
}

export interface RegisterFileInput {
  projectId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export function registerFile(input: RegisterFileInput): FileAsset {
  const id = generateFileId();
  const now = new Date().toISOString();
  const detectedMime = detectMimeType(input.fileName, input.mimeType);
  const deterministicRole = classifyByExtension(input.fileName);

  const file: FileAsset = {
    id,
    projectId: input.projectId,
    fileName: input.fileName,
    originalName: input.fileName,
    mimeType: detectedMime,
    sizeBytes: input.sizeBytes,
    role: deterministicRole,
    status: deterministicRole !== FileRole.UNKNOWN
      ? FileStatus.CLASSIFIED
      : FileStatus.REGISTERED,
    uploadedAt: now,
    extractedEntities: [],
  };

  fileBufferCache.set(id, input.buffer);
  store.addFile(file);

  store.addAuditEvent({
    id: generateCorrelationId(),
    projectId: input.projectId,
    action: AuditAction.FILE_UPLOADED,
    actor: "system",
    details: {
      fileId: id,
      fileName: input.fileName,
      sizeBytes: input.sizeBytes,
      deterministicRole: deterministicRole,
    },
    timestamp: now,
  });

  log.info("File registered", { fileId: id, fileName: input.fileName, role: deterministicRole });
  return file;
}

export async function classifyFiles(
  projectId: string,
  correlationId?: string,
): Promise<FileAsset[]> {
  const files = store.getProjectFiles(projectId);
  const unclassified = files.filter(
    (f) => f.role === FileRole.UNKNOWN || f.status === FileStatus.REGISTERED,
  );

  if (unclassified.length === 0) return files;

  const prompt = buildFileClassificationPrompt(
    unclassified.map((f) => ({
      name: f.fileName,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
    })),
  );

  const result = await callGeminiStructured(
    [prompt],
    FileClassificationOutputSchema,
    { correlationId, promptVersion: FILE_CLASS_PROMPT_VERSION },
  );

  for (const classification of result.data.classifications) {
    const file = unclassified.find((f) => f.fileName === classification.fileName);
    if (file) {
      store.updateFile(file.id, {
        role: classification.role,
        status: FileStatus.CLASSIFIED,
        summary: classification.suggestedSummary,
      });

      store.addAuditEvent({
        id: generateCorrelationId(),
        projectId,
        action: AuditAction.FILE_CLASSIFIED,
        actor: "system",
        details: {
          fileId: file.id,
          fileName: file.fileName,
          role: classification.role,
          confidence: classification.confidence,
        },
        correlationId,
        timestamp: new Date().toISOString(),
      });
    }
  }

  log.info("Files classified", {
    projectId,
    classifiedCount: result.data.classifications.length,
  }, correlationId);

  return store.getProjectFiles(projectId);
}

export function getProjectFiles(projectId: string): FileAsset[] {
  return store.getProjectFiles(projectId);
}
