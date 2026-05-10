type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  level: LogLevel;
  message: string;
  correlationId?: string;
  service?: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel) || "debug";

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[MIN_LEVEL];
}

function emit(entry: LogEntry) {
  if (!shouldLog(entry.level)) return;
  const line = JSON.stringify(entry);
  if (entry.level === "error") {
    console.error(line);
  } else if (entry.level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export function createLogger(service: string) {
  return {
    debug(message: string, data?: Record<string, unknown>, correlationId?: string) {
      emit({ level: "debug", message, service, data, correlationId, timestamp: new Date().toISOString() });
    },
    info(message: string, data?: Record<string, unknown>, correlationId?: string) {
      emit({ level: "info", message, service, data, correlationId, timestamp: new Date().toISOString() });
    },
    warn(message: string, data?: Record<string, unknown>, correlationId?: string) {
      emit({ level: "warn", message, service, data, correlationId, timestamp: new Date().toISOString() });
    },
    error(message: string, data?: Record<string, unknown>, correlationId?: string) {
      emit({ level: "error", message, service, data, correlationId, timestamp: new Date().toISOString() });
    },
  };
}
