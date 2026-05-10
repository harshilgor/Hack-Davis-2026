export const config = {
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || "",
    model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
    maxRetries: 3,
    timeoutMs: 60_000,
    maxOutputTokens: 8192,
  },
  app: {
    name: "QueueBreaker AI",
    version: "0.1.0",
    env: (process.env.NODE_ENV || "development") as "development" | "production" | "test",
  },
  upload: {
    maxFileSizeMB: 50,
    allowedExtensions: [
      ".pdf", ".csv", ".dxf", ".ifc",
      ".raw", ".dymac", ".sav", ".dyr",
      ".doc", ".docx", ".xlsx",
      ".png", ".jpg", ".jpeg", ".svg",
      ".json", ".yaml", ".txt",
    ],
  },
} as const;
