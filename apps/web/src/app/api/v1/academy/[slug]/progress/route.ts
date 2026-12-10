import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ConsinzoError } from "@consinzo/shared";
import {
  getAcademyCourseProgressSnapshot,
  submitAcademyTheoryAnswer,
  toggleAcademyLessonCompletion,
} from "@/lib/academy-progress";
import { getSessionUser } from "@/lib/auth";

function errorToNextResponse(error: unknown) {
  if (error instanceof ConsinzoError) {
    return NextResponse.json(error.toApiResponse(), { status: error.status });
  }
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Unexpected server error." } },
    { status: 500 }
  );
}

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle_lesson"),
    lessonId: z.string().min(1).max(160),
    completed: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("submit_theory"),
    questionId: z.string().min(1).max(80),
    answer: z.string().min(1).max(1000),
  }),
]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await getSessionUser();
    const progress = await getAcademyCourseProgressSnapshot(slug, session?.id ?? null);
    return NextResponse.json(
      { progress },
      {
        status: 200,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  } catch (error) {
    return errorToNextResponse(error);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sign in to save your verified progress." } },
        { status: 401 }
      );
    }

    const { slug } = await context.params;
    const raw = await req.json().catch(() => null);
    const parsed = ActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid progress action payload." } },
        { status: 400 }
      );
    }

    if (parsed.data.action === "toggle_lesson") {
      const progress = await toggleAcademyLessonCompletion({
        userId: session.id,
        courseSlug: slug,
        lessonId: parsed.data.lessonId,
        completed: parsed.data.completed,
      });
      return NextResponse.json({ progress }, { status: 200 });
    }

    const { snapshot, graded } = await submitAcademyTheoryAnswer({
      userId: session.id,
      courseSlug: slug,
      questionId: parsed.data.questionId,
      answer: parsed.data.answer,
    });
    return NextResponse.json({ progress: snapshot, graded }, { status: 200 });
  } catch (error) {
    return errorToNextResponse(error);
  }
}
