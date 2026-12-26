import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { registrationsToCsv } from "@/lib/organizer/event-model";
import {
  bulkUpdateRegistrations,
  createRegistration,
  exportEventRegistrations,
  importRegistrations,
  listEventRegistrations,
  promoteWaitlist,
} from "@/lib/organizer/events";
import { RegistrationActionSchema, RegistrationQuerySchema } from "@/lib/organizer/schemas";
import { PRIVATE_NO_STORE, requireOrganizer } from "@/lib/organizer/session";

type Context = { params: Promise<{ slug: string }> };

export async function GET(req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const { format, ...query } = RegistrationQuerySchema.parse(
      Object.fromEntries(new URL(req.url).searchParams)
    );
    if (format === "csv") {
      const rows = await exportEventRegistrations(actor, slug, query);
      // The byte-order mark makes Excel read names in any script correctly.
      return new NextResponse(`\uFEFF${registrationsToCsv(rows)}`, {
        headers: {
          ...PRIVATE_NO_STORE,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${slug}-registrations.csv"`,
        },
      });
    }
    return NextResponse.json(await listEventRegistrations(actor, slug, query), { headers: PRIVATE_NO_STORE });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const body = RegistrationActionSchema.parse(await req.json());
    switch (body.action) {
      case "create": {
        const { action: _action, ...input } = body;
        const registration = await createRegistration(actor, slug, input);
        return NextResponse.json({ registration }, { status: 201 });
      }
      case "import":
        return NextResponse.json({ result: await importRegistrations(actor, slug, body.attendees) }, { status: 201 });
      case "bulk":
        return NextResponse.json({ result: await bulkUpdateRegistrations(actor, slug, body.ids, body.operation) });
      case "promote_waitlist":
        return NextResponse.json({ result: await promoteWaitlist(actor, slug) });
    }
  } catch (err) {
    return handleApiError(err);
  }
}
