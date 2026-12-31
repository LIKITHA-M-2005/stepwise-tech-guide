import { createFileRoute } from "@tanstack/react-router";
import { decisionSchema } from "@/lib/campus";

export const Route = createFileRoute("/api/admin/bookings/$id/decision")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        const { BOOKING_FIELDS, readBody, readId, requireAdmin, respond, unwrap } =
          await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          const { status } = await readBody(request, decisionSchema);
          return unwrap(
            await db
              .from("bookings")
              .update({ status })
              .eq("id", readId(params.id))
              .select(BOOKING_FIELDS)
              .single(),
          );
        });
      },
    },
  },
});
