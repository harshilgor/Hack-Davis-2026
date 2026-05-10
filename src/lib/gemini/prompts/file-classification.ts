import { z } from "zod";
import { FileRole } from "../../models/enums";

export const PROMPT_VERSION = "file-class-v1";

export const FileClassificationOutputSchema = z.object({
  classifications: z.array(z.object({
    fileName: z.string(),
    role: z.nativeEnum(FileRole),
    confidence: z.number().min(0).max(1),
    reasoning: z.string(),
    suggestedSummary: z.string(),
  })),
});

export type FileClassificationOutput = z.infer<typeof FileClassificationOutputSchema>;

export function buildFileClassificationPrompt(
  files: { name: string; mimeType: string; sizeBytes: number }[],
): string {
  const fileList = files.map((f, i) =>
    `${i + 1}. ${f.name} (${f.mimeType}, ${(f.sizeBytes / 1024).toFixed(1)} KB)`
  ).join("\n");

  return `You are a file classification engine for an interconnection and PSS/E project workflow system.

Classify each uploaded file into one of these roles based on its name, extension, and type:
- project_overview: Application forms, project summaries, cover letters
- site_plan: Site layouts, maps, geographic data
- equipment_schedule: Equipment specs, datasheets, nameplate data
- interconnection_data: Interconnection applications, queue positions, utility responses
- utility_document: Utility tariffs, standards, requirements documents
- study_assumptions: Study basis documents, assumptions lists, scenarios
- psse_input: PSS/E .raw, .sav, .dymac, .dyr files or related data
- one_line_diagram: Single-line diagrams, electrical schematics
- reactive_capability: P-Q curves, reactive capability data
- dynamic_model: Dynamic model files, machine parameters
- weather_data: Weather/solar/wind resource data
- unknown: Cannot determine role

Files to classify:
${fileList}

Return ONLY valid JSON:
{
  "classifications": [
    {
      "fileName": "<name>",
      "role": "<role>",
      "confidence": <0.0-1.0>,
      "reasoning": "<why this classification>",
      "suggestedSummary": "<brief description of likely contents>"
    }
  ]
}`;
}
