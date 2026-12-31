import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/resources/")({
  server: {
    handlers: {
      GET: async () => {
        const { respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const { supabasePublic } = await import("@/integrations/supabase/client.server");
          return unwrap(
            await supabasePublic.from("resources").select("*").eq("is_active", true).order("id"),
          );
        });
      },
    },
  },
});
