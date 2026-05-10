import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as clarificationService from "@/lib/services/clarification.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

const AnswerSchema = z.object({
  questionId: z.string(),
  answer: z.string().min(1).max(5000),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const questions = clarificationService.getOpenQuestions(projectId);
    return NextResponse.json({ questions });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const { projectId } = await params;
    const body = await req.json();
    const validated = AnswerSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: validated.error.issues },
        { status: 400 },
      );
    }

    const resolved = clarificationService.answerQuestion(
      projectId,
      validated.data.questionId,
      validated.data.answer,
    );

    return NextResponse.json({ question: resolved });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
