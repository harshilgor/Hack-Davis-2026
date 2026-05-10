import { z } from "zod";
import { IntentType } from "../../models/enums";

export const PROMPT_VERSION = "intent-v1";

export const IntentClassificationOutputSchema = z.object({
  intents: z.array(z.object({
    intent: z.nativeEnum(IntentType),
    confidence: z.number().min(0).max(1),
  })),
  primaryIntent: z.nativeEnum(IntentType),
  reasoning: z.string(),
});

export type IntentClassificationOutput = z.infer<typeof IntentClassificationOutputSchema>;

export function buildIntentClassificationPrompt(
  userMessage: string,
  hasFiles: boolean,
  fileNames: string[],
  projectContext?: string,
): string {
  return `You are an intent classification engine for an interconnection and PSS/E workflow system called QueueBreaker AI.

Classify the user's request into one or more of these intents. Assign a confidence score (0.0-1.0) to each applicable intent.

Available intents:
- create_project_workspace: User wants to create a new project or workspace
- analyze_uploaded_files: User wants to analyze files they've uploaded
- build_dashboard: User wants to create a dashboard view
- build_workstation: User wants to create a full workstation with files and tools
- extract_project_data: User wants to extract structured data from files or descriptions
- prepare_psse_inputs: User wants to prepare inputs for PSS/E power flow studies
- generate_psse_plan: User wants a plan for PSS/E analysis workflow
- summarize_project: User wants a summary of current project state
- request_missing_information: User is providing information that was previously missing
- modify_existing_project: User wants to change something in an existing project
- export_artifacts: User wants to export or download generated artifacts

Context:
- User has uploaded files: ${hasFiles}
${fileNames.length > 0 ? `- File names: ${fileNames.join(", ")}` : ""}
${projectContext ? `- Project context: ${projectContext}` : ""}

User message: "${userMessage}"

Return ONLY valid JSON with this structure:
{
  "intents": [
    { "intent": "<intent_type>", "confidence": <0.0-1.0> }
  ],
  "primaryIntent": "<most_likely_intent>",
  "reasoning": "<brief explanation of classification>"
}

Rules:
- Include ALL applicable intents, not just the primary one
- A single message can map to multiple intents (e.g., "Create a workstation with all these files" maps to build_workstation + analyze_uploaded_files + extract_project_data)
- Only include intents with confidence >= 0.3
- The primaryIntent must be the intent with highest confidence
- Be precise in your reasoning`;
}
