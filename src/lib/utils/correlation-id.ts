import { v4 as uuidv4 } from "uuid";

export function generateCorrelationId(): string {
  return uuidv4();
}

export function generateProjectId(): string {
  return `proj_${uuidv4().replace(/-/g, "").slice(0, 16)}`;
}

export function generateFileId(): string {
  return `file_${uuidv4().replace(/-/g, "").slice(0, 16)}`;
}

export function generateConversationId(): string {
  return `conv_${uuidv4().replace(/-/g, "").slice(0, 16)}`;
}

export function generateJobId(): string {
  return `job_${uuidv4().replace(/-/g, "").slice(0, 16)}`;
}
