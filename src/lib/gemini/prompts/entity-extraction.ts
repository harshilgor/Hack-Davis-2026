import { z } from "zod";
import { ConfidenceLevel } from "../../models/enums";

export const PROMPT_VERSION = "extraction-v1";

export const ExtractedEntitySchema = z.object({
  key: z.string(),
  value: z.unknown(),
  category: z.enum([
    "project_info", "bus_data", "generator_data", "transformer_data",
    "line_data", "load_data", "shunt_data", "study_assumptions",
    "interconnection", "site", "equipment", "financial", "timeline",
  ]),
  confidence: z.nativeEnum(ConfidenceLevel),
  source: z.string(),
});

export const ExtractionOutputSchema = z.object({
  entities: z.array(ExtractedEntitySchema),
  summary: z.string(),
  warnings: z.array(z.string()),
  missingCriticalFields: z.array(z.string()),
});

export type ExtractionOutput = z.infer<typeof ExtractionOutputSchema>;

export function buildEntityExtractionPrompt(
  fileContent: string,
  fileName: string,
  fileRole: string,
  existingFacts?: string,
): string {
  return `You are a structured entity extraction engine for power systems interconnection projects.

Extract every piece of structured data from this file content that is relevant to an interconnection or PSS/E workflow.

File: ${fileName}
Classified role: ${fileRole}
${existingFacts ? `\nAlready known facts:\n${existingFacts}` : ""}

File content:
${fileContent}

For each extracted entity, provide:
- key: normalized field name (e.g., "project_capacity_mw", "poi_bus_number", "generator_rated_mva")
- value: the extracted value
- category: one of [project_info, bus_data, generator_data, transformer_data, line_data, load_data, shunt_data, study_assumptions, interconnection, site, equipment, financial, timeline]
- confidence: "high" (explicitly stated in document), "medium" (inferred from context), "low" (uncertain/ambiguous), "unverified" (needs confirmation)
- source: brief description of where in the document this was found

Also identify:
- A brief summary of what this file contains
- Any warnings about data quality or conflicts
- Critical fields that are expected for this file type but are missing

Return ONLY valid JSON:
{
  "entities": [
    { "key": "<field>", "value": <value>, "category": "<category>", "confidence": "<level>", "source": "<where>" }
  ],
  "summary": "<file summary>",
  "warnings": ["<warning1>", ...],
  "missingCriticalFields": ["<field1>", ...]
}

Rules:
- Extract ALL data, not just PSS/E-specific fields
- Convert units where standard (e.g., kVA → MVA, percent → per unit on 100 MVA base)
- Flag conflicting data points
- Do not fabricate values — if uncertain, use "low" or "unverified" confidence
- Include provenance for every extracted field`;
}
