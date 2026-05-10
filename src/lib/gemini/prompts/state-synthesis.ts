import { z } from "zod";

export const PROMPT_VERSION = "synthesis-v1";

export const StateSynthesisOutputSchema = z.object({
  projectSummary: z.string(),
  keyFacts: z.array(z.object({
    field: z.string(),
    value: z.string(),
    status: z.enum(["confirmed", "inferred", "conflicting", "missing"]),
  })),
  completenessScore: z.number().min(0).max(100),
  missingCriticalInfo: z.array(z.string()),
  conflictingData: z.array(z.object({
    field: z.string(),
    values: z.array(z.string()),
    recommendation: z.string(),
  })),
  readinessAssessment: z.string(),
  nextStepRecommendation: z.string(),
});

export type StateSynthesisOutput = z.infer<typeof StateSynthesisOutputSchema>;

export function buildStateSynthesisPrompt(
  projectName: string,
  facts: string,
  files: string,
  conversationContext: string,
): string {
  return `You are a project state synthesis engine for interconnection and PSS/E workflows.

Analyze all available project data and produce a comprehensive state summary.

Project: ${projectName}

Extracted facts:
${facts}

Available files:
${files}

Conversation context:
${conversationContext}

Synthesize the current project state:
1. Create a human-readable summary
2. List key facts with their status (confirmed/inferred/conflicting/missing)
3. Score overall data completeness (0-100)
4. Identify missing critical information
5. Flag any conflicting data points
6. Assess readiness for next workflow steps
7. Recommend the next action

Return ONLY valid JSON:
{
  "projectSummary": "<comprehensive summary>",
  "keyFacts": [
    { "field": "<name>", "value": "<value>", "status": "confirmed|inferred|conflicting|missing" }
  ],
  "completenessScore": <0-100>,
  "missingCriticalInfo": ["<field1>", ...],
  "conflictingData": [
    { "field": "<name>", "values": ["<val1>", "<val2>"], "recommendation": "<how to resolve>" }
  ],
  "readinessAssessment": "<assessment>",
  "nextStepRecommendation": "<what to do next>"
}

Critical fields for interconnection projects:
- Project name, type, capacity (MW)
- Location and point of interconnection (POI)
- Voltage level
- Target COD
- Bus data, generator data, transformer data
- Study assumptions (base MVA, frequency, contingency type)
- Dynamic model parameters`;
}
