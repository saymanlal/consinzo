import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth";
import { isValidAvatarValue } from "@/lib/avatars";
import { getUserProfileById, updateUserProfileSafe } from "@/lib/data-adapter";
import { isValidHandleExtension } from "@/lib/handle-extensions";
import { handleApiError } from "@/lib/http";

const ProfileUpdateSchema = z.object({
  displayName: z.string().min(2).max(60).optional(),
  bio: z.string().max(400).optional(),
  city: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  githubUrl: z.string().url().or(z.literal("")).optional(),
  websiteUrl: z.string().url().or(z.literal("")).optional(),
  xUrl: z.string().url().or(z.literal("")).optional(),
  linkedinUrl: z.string().url().or(z.literal("")).optional(),
  avatarUrl: z
    .string()
    .refine(isValidAvatarValue, "Invalid avatar preset, HTTPS URL, or image file.")
    .optional(),
  handleExtension: z
    .string()
    .refine(isValidHandleExtension, "Unsupported Web3 handle extension.")
    .optional(),
});

export async function GET() {
  try {
    const session = await requireSessionUser();
    const profile = await getUserProfileById(session.id);
    if (!profile) return NextResponse.json({ profile: null }, { status: 404 });
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireSessionUser();
    const updates = ProfileUpdateSchema.parse(await req.json());
    // Notice: totalPoints, roles, challengesCompleted are NEVER updatable from client PATCH
    const profile = await updateUserProfileSafe(session.id, updates);
    if (!profile) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
