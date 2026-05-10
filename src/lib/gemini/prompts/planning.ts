import { z } from "zod";

export const PROMPT_VERSION = "planning-v1";

export const PlanOutputSchema = z.object({
  summary: z.string(),
  actions: z.array(z.object({
    title: z.string(),
    description: z.string(),
    priority: z.number().min(1).max(10),
    category: z.enum([
      "data_collection", "analysis", "psse_preparation",
      "review", "documentation", "coordination", "validation",
    ]),
    requiredInputs: z.array(z.string()),
    estimatedEffort: z.string(),
  })),
  assumptions: z.array(z.string()),
  risks: z.array(z.string()),
  recommendedWorkflow: z.string(),
});

export type PlanOutput = z.infer<typeof PlanOutputSchema>;

export function buildPlanningPrompt(
  projectSummary: string,
  extractedFacts: string,
  intents: string,
  openQuestions: string,
  files: string,
): string {
  return `You are a project planning engine for interconnection and PSS/E workflows.

Based on the current project state, create a structured action plan.

Project summary:
${projectSummary}

Extracted facts:
${extractedFacts}

User intents:
${intents}

Open questions / missing info:
${openQuestions}

Available files:
${files}

Create a prioritized action plan with:
- Clear, actionable steps
- Priority ordering (1 = highest, 10 = lowest)
- Category classification
- Required inputs for each step
- Estimated effort

Return ONLY valid JSON:
{
  "summary": "<overall plan summary>",
  "actions": [
    {
      "title": "<action title>",
      "description": "<detailed description>",
      "priority": <1-10>,
      "category": "<data_collection|analysis|psse_preparation|review|documentation|coordination|validation>",
      "requiredInputs": ["<input1>", ...],
      "estimatedEffort": "<time estimate>"
    }
  ],
  "assumptions": ["<assumption1>", ...],
  "risks": ["<risk1>", ...],
  "recommendedWorkflow": "<recommended sequence of actions>"
}

Rules:
- Only include actions that are relevant to the identified intents
- Prioritize data completeness before analysis steps
- Include validation steps
- Flag any blocking dependencies
- Be concrete and specific, not generic`;
}
