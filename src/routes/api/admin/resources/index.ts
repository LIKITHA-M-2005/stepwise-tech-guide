import { createFileRoute } from "@tanstack/react-router";
import { resourceSchema } from "@/lib/campus";

export const Route = createFileRoute("/api/admin/resources/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { requireAdmin, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          return unwrap(await db.from("resources").select("*").order("id"));
        });
      },
      POST: async ({ request }) => {
        const { readBody, requireAdmin, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          const resource = await readBody(request, resourceSchema);
          return unwrap(await db.from("resources").insert(resource).select().single());
        }, 201);
      },
    },
  },
});
