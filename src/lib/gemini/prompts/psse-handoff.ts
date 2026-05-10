import { z } from "zod";

export const PROMPT_VERSION = "psse-handoff-v1";

export const PSSEHandoffOutputSchema = z.object({
  userObjective: z.string(),
  normalizedFacts: z.array(z.object({
    key: z.string(),
    value: z.unknown(),
    source: z.string(),
    confidence: z.string(),
  })),
  relevantFiles: z.array(z.string()),
  authoritativeDataSources: z.array(z.string()),
  assumptions: z.array(z.string()),
  missingFields: z.array(z.string()),
  recommendedWorkflow: z.string(),
  executionMode: z.enum(["full_model_build", "incremental_update", "validation_only", "sensitivity_analysis"]),
  constraints: z.array(z.string()),
  validationNotes: z.array(z.string()),
});

export type PSSEHandoffOutput = z.infer<typeof PSSEHandoffOutputSchema>;

export function buildPSSEHandoffPrompt(
  projectSummary: string,
  facts: string,
  files: string,
  userGoal: string,
): string {
  return `You are a PSS/E workflow handoff preparation engine.

Prepare a structured handoff package for downstream PSS/E generation or analysis.

Project summary:
${projectSummary}

Extracted facts:
${facts}

Available files:
${files}

User's stated goal:
${userGoal}

Create a clean handoff object that a PSS/E code generation system can consume:

Return ONLY valid JSON:
{
  "userObjective": "<clear statement of what the user wants to achieve>",
  "normalizedFacts": [
    { "key": "<field>", "value": <value>, "source": "<file or user input>", "confidence": "<high/medium/low>" }
  ],
  "relevantFiles": ["<file1>", ...],
  "authoritativeDataSources": ["<source1>", ...],
  "assumptions": ["<assumption1>", ...],
  "missingFields": ["<field1>", ...],
  "recommendedWorkflow": "<step-by-step PSS/E workflow>",
  "executionMode": "full_model_build|incremental_update|validation_only|sensitivity_analysis",
  "constraints": ["<constraint1>", ...],
  "validationNotes": ["<note1>", ...]
}

Rules:
- Normalize all values to PSS/E-compatible formats
- Flag any fields that need human verification before use
- Recommend the most appropriate execution mode
- Include validation notes for downstream consumers
- Do not generate PSS/E Python code — only prepare the structured input`;
}
