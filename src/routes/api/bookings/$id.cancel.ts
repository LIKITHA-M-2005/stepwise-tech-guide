import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/bookings/$id/cancel")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        const { BOOKING_FIELDS, readId, requireUser, respond, unwrap } =
          await import("@/lib/api.server");
        return respond(async () => {
          const { db, userId } = await requireUser(request);
          return unwrap(
            await db
              .from("bookings")
              .update({ status: "Cancelled" })
              .eq("id", readId(params.id))
              .eq("user_id", userId)
              .select(BOOKING_FIELDS)
              .single(),
          );
        });
      },
    },
  },
});
