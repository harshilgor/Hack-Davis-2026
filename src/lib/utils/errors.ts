export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "VALIDATION_ERROR", 400, details);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`, "NOT_FOUND", 404, { resource, id });
    this.name = "NotFoundError";
  }
}

export class GeminiError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "GEMINI_ERROR", 502, details);
    this.name = "GeminiError";
  }
}

export class WorkflowError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "WORKFLOW_ERROR", 409, details);
    this.name = "WorkflowError";
  }
}

export function toErrorResponse(err: unknown): { error: string; code: string; details?: Record<string, unknown> } {
  if (err instanceof AppError) {
    return { error: err.message, code: err.code, details: err.details };
  }
  const message = err instanceof Error ? err.message : "Unknown error";
  return { error: message, code: "INTERNAL_ERROR" };
}

export function getStatusCode(err: unknown): number {
  if (err instanceof AppError) return err.statusCode;
  return 500;
}
