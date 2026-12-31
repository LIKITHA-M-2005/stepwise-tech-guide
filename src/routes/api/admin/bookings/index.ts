import { createFileRoute } from "@tanstack/react-router";
import { STATUSES } from "@/lib/campus";

export const Route = createFileRoute("/api/admin/bookings/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { BOOKING_FIELDS, requireAdmin, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          const wanted = new URL(request.url).searchParams.get("status");
          const status = STATUSES.find((item) => item === wanted);
          let query = db
            .from("bookings")
            .select(BOOKING_FIELDS)
            .order("booking_date", { ascending: status === "Pending" })
            .order("id")
            .limit(200);
          if (status) query = query.eq("status", status);
          return unwrap(await query);
        });
      },
    },
  },
});
