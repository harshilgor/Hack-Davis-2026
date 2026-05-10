import { NextResponse } from "next/server";
import { config } from "@/lib/config";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    version: config.app.version,
    name: config.app.name,
    env: config.app.env,
    geminiConfigured: !!config.gemini.apiKey,
    timestamp: new Date().toISOString(),
  });
}
