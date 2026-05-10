import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ProjectType } from "@/lib/models/enums";
import * as projectService from "@/lib/services/project.service";
import { toErrorResponse, getStatusCode } from "@/lib/utils/errors";

const CreateProjectSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.nativeEnum(ProjectType),
  capacityMW: z.number().positive().optional(),
  location: z.string().optional(),
  targetPOI: z.string().optional(),
  targetCOD: z.string().optional(),
  voltageLevel: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = CreateProjectSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: validated.error.issues },
        { status: 400 },
      );
    }

    const project = projectService.createProject(validated.data);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}

export async function GET() {
  try {
    const projects = projectService.listProjects();
    return NextResponse.json({ projects });
  } catch (err) {
    return NextResponse.json(toErrorResponse(err), { status: getStatusCode(err) });
  }
}
