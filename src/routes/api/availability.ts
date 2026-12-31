import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/availability")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { readDate, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const date = readDate(request);
          const { supabasePublic } = await import("@/integrations/supabase/client.server");
          return unwrap(await supabasePublic.rpc("get_busy_slots", { _date: date }));
        });
      },
    },
  },
});
