import { createFileRoute } from "@tanstack/react-router";
import { bookingSchema } from "@/lib/campus";

export const Route = createFileRoute("/api/bookings/")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { BOOKING_FIELDS, readBody, requireUser, respond, unwrap } =
          await import("@/lib/api.server");
        return respond(async () => {
          const { db, userId, email } = await requireUser(request);
          const booking = await readBody(request, bookingSchema);
          return unwrap(
            await db
              .from("bookings")
              .insert({ ...booking, user_id: userId, requester_email: email })
              .select(BOOKING_FIELDS)
              .single(),
          );
        }, 201);
      },
    },
  },
});
