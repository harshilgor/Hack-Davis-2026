import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are an expert power systems engineer specializing in PSS/E interconnection studies.

You are given documents uploaded by a user for an interconnection queue project. These may include:
- Application/Project Form (contains project name, capacity, POI, voltage levels, area/zone info)
- One-Line Diagram (contains bus topology, transformer connections, line configurations)
- Equipment Data Sheets (contain generator ratings, impedances, MVA, voltage setpoints)
- Reactive Capability Curve (contains MVAR limits, power factor ranges)
- Dynamic Model files (.dymac — machine model parameters)
- Raw PSS/E files (.raw — bus/branch/gen/load data)
- Saved case files (.sav)

Your job: Extract every piece of data relevant to building a PSS/E power flow model and return it as structured JSON.

Return ONLY valid JSON with this exact structure (use null for unknown fields):
{
  "projectInfo": {
    "name": "string or null",
    "type": "Solar|Wind|BESS|Hybrid|Data Center|Other or null",
    "capacityMW": "number or null",
    "location": "string or null",
    "targetPOI": "string or null",
    "targetCOD": "string or null",
    "voltageLevel": "string or null"
  },
  "busData": {
    "busNumber": "number or null",
    "busName": "string or null",
    "nominalVoltage": "number or null",
    "busType": "Swing|PV|PQ or null",
    "areaNumber": "number or null",
    "zoneNumber": "number or null"
  },
  "generatorData": {
    "genBusNumber": "number or null",
    "machineId": "string or null",
    "ratedMVA": "number or null",
    "activePower": "number or null",
    "reactivePower": "number or null",
    "maxMVAR": "number or null",
    "minMVAR": "number or null",
    "terminalVoltage": "number or null",
    "machineImpedance": "string or null",
    "powerFactor": "number or null"
  },
  "transformerData": {
    "xfrmFromBus": "number or null",
    "xfrmToBus": "number or null",
    "xfrmMVA": "number or null",
    "primaryVoltage": "number or null",
    "secondaryVoltage": "number or null",
    "xfrmImpedance": "string or null",
    "tapRatio": "number or null"
  },
  "lineData": {
    "lineFromBus": "number or null",
    "lineToBus": "number or null",
    "circuitId": "string or null",
    "resistance": "number or null",
    "reactance": "number or null",
    "susceptance": "number or null",
    "normalRating": "number or null",
    "emergencyRating": "number or null"
  },
  "loadData": {
    "loadBusNumber": "number or null",
    "activeLoad": "number or null",
    "reactiveLoad": "number or null"
  },
  "shuntData": {
    "shuntBusNumber": "number or null",
    "shuntG": "number or null",
    "shuntB": "number or null"
  },
  "studyAssumptions": {
    "baseMVA": "number or null",
    "systemFreq": "number or null",
    "studyYear": "number or null",
    "contingencyType": "N-1|N-2 or null",
    "studyScenario": "Summer Peak|Winter Peak|Light Load or null"
  },
  "extractionNotes": "string — any observations, warnings, or assumptions you made during extraction"
}

Important rules:
- If a document is an image (one-line diagram, capability curve), analyze the visual content thoroughly.
- For .raw or .sav text files, parse the PSS/E data records directly.
- For .dymac files, extract machine model parameters.
- If multiple values could apply (e.g., multiple buses), use the primary POI bus.
- Convert units as needed (e.g., kVA to MVA, percent impedance to pu on 100 MVA base).
- Return ONLY the JSON object, no markdown fencing, no explanation text.`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    parts.push({ text: SYSTEM_PROMPT });

    const fileDescriptions: string[] = [];

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const base64 = Buffer.from(bytes).toString("base64");

      let mimeType = file.type || "application/octet-stream";
      const name = file.name.toLowerCase();

      if (name.endsWith(".raw") || name.endsWith(".dymac") || name.endsWith(".sav")) {
        mimeType = "text/plain";
      }
      if (name.endsWith(".csv")) {
        mimeType = "text/csv";
      }

      const isTextType = mimeType.startsWith("text/") ||
        name.endsWith(".raw") || name.endsWith(".dymac") || name.endsWith(".sav") || name.endsWith(".csv");

      if (isTextType) {
        const textContent = Buffer.from(bytes).toString("utf-8");
        parts.push({
          text: `\n--- File: ${file.name} (${mimeType}) ---\n${textContent}\n--- End of ${file.name} ---`,
        });
      } else {
        parts.push({
          inlineData: { mimeType, data: base64 },
        });
      }

      fileDescriptions.push(`${file.name} (${(file.size / 1024).toFixed(1)} KB, ${mimeType})`);
    }

    parts.push({
      text: `\nThe user uploaded these ${files.length} files:\n${fileDescriptions.map((d, i) => `${i + 1}. ${d}`).join("\n")}\n\nAnalyze all files and extract PSS/E model parameters. Return ONLY valid JSON.`,
    });

    const result = await model.generateContent(parts);
    const responseText = result.response.text();

    let parsed;
    try {
      const cleaned = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = {
        extractionNotes: "Gemini returned a response but it could not be parsed as JSON. Raw response included.",
        rawResponse: responseText,
      };
    }

    return NextResponse.json({
      success: true,
      filesProcessed: files.length,
      fileNames: files.map((f) => f.name),
      extracted: parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Gemini parse error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
