import { createFileRoute } from "@tanstack/react-router";
import { resourceSchema } from "@/lib/campus";

export const Route = createFileRoute("/api/admin/resources/$id")({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        const { readBody, readId, requireAdmin, respond, unwrap } =
          await import("@/lib/api.server");
        return respond(async () => {
          const { db } = await requireAdmin(request);
          const resource = await readBody(request, resourceSchema);
          return unwrap(
            await db
              .from("resources")
              .update(resource)
              .eq("id", readId(params.id))
              .select()
              .single(),
          );
        });
      },
    },
  },
});
