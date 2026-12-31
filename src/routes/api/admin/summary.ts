import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/admin/summary")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { requireAdmin, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          return unwrap(await db.rpc("get_admin_summary").single());
        });
      },
    },
  },
});
