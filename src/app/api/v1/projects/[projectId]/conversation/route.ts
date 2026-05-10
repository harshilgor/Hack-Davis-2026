import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as orchestrationService from "@/lib/services/orchestration.service";
import * as conversationService from "@/lib/services/conversation.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

const ConversationTurnSchema = z.object({
  message: z.string().min(1).max(10_000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const body = await req.json();
    const validated = ConversationTurnSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: validated.error.issues },
        { status: 400 },
      );
    }

    const result = await orchestrationService.processUserMessage(
      projectId,
      validated.data.message,
    );

    return NextResponse.json({
      assistantMessage: result.assistantMessage,
      actions: result.actions,
      workflowStage: result.workflowStage,
      openQuestions: result.openQuestions,
      plan: result.plan,
      extractedFactsCount: result.extractedFacts.length,
      projectState: result.projectState,
    });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const history = conversationService.getHistory(projectId);
    return NextResponse.json({ history });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
