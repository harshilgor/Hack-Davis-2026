import { z } from "zod";
import { QuestionPriority } from "../../models/enums";

export const PROMPT_VERSION = "clarification-v1";

export const ClarificationOutputSchema = z.object({
  questions: z.array(z.object({
    question: z.string(),
    context: z.string(),
    targetField: z.string(),
    priority: z.nativeEnum(QuestionPriority),
    whyNeeded: z.string(),
  })),
  canProceedWithoutAnswers: z.boolean(),
  proceedingRisks: z.string(),
});

export type ClarificationOutput = z.infer<typeof ClarificationOutputSchema>;

export function buildClarificationPrompt(
  projectSummary: string,
  extractedFacts: string,
  missingFields: string[],
  workflowGoal: string,
  previousQuestions?: string[],
): string {
  return `You are a clarification engine for an interconnection and PSS/E workflow system.

Your job is to generate targeted, specific, high-value questions to fill in missing information that is REQUIRED for the current workflow step.

Current project state:
${projectSummary}

Extracted facts so far:
${extractedFacts}

Missing or uncertain fields:
${missingFields.map((f) => `- ${f}`).join("\n")}

Current workflow goal: ${workflowGoal}
${previousQuestions?.length ? `\nQuestions already asked (do NOT repeat):\n${previousQuestions.map((q) => `- ${q}`).join("\n")}` : ""}

Generate 1-5 targeted clarification questions. Each question must:
- Be specific to a missing data field
- Be answerable with a concrete value, file reference, or yes/no
- NOT be generic (bad: "Can you provide more detail?")
- NOT repeat previously asked questions
- Be tied to a real workflow need

Good examples:
- "What is the rated capacity of the generator at the POI in MVA?"
- "Which file contains the authoritative interconnection voltage level?"
- "Should the system prepare PSS/E-ready inputs or only a project summary dashboard?"
- "Is there an existing PSS/E base case (.raw or .sav) to start from?"

Bad examples:
- "Can you tell me more about the project?"
- "Do you have any other files?"
- "What would you like to do?"

Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "<the specific question>",
      "context": "<why this information matters>",
      "targetField": "<which data field this resolves>",
      "priority": "blocking|high|medium|low",
      "whyNeeded": "<what workflow step needs this>"
    }
  ],
  "canProceedWithoutAnswers": <true/false>,
  "proceedingRisks": "<what we lose or get wrong if we proceed without these answers>"
}`;
}
