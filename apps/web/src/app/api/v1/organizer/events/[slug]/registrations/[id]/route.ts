import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { deleteRegistration, updateRegistration } from "@/lib/organizer/events";
import { UpdateRegistrationSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

type Context = { params: Promise<{ slug: string; id: string }> };

export async function PATCH(req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug, id } = await params;
    const patch = UpdateRegistrationSchema.parse(await req.json());
    const registration = await updateRegistration(actor, slug, id, patch);
    return NextResponse.json({ registration });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug, id } = await params;
    await deleteRegistration(actor, slug, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
