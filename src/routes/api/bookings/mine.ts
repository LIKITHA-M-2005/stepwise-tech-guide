import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/bookings/mine")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { BOOKING_FIELDS, requireUser, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { db, userId } = await requireUser(request);
          return unwrap(
            await db
              .from("bookings")
              .select(BOOKING_FIELDS)
              .eq("user_id", userId)
              .order("id", { ascending: false })
              .limit(200),
          );
        });
      },
    },
  },
});
