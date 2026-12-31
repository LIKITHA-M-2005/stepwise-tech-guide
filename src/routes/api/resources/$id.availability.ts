import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/resources/$id/availability")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { readDate, readId, respond, unwrap } = await import("@/lib/api.server");
        return respond(async () => {
          const id = readId(params.id);
          const date = readDate(request);
          const { supabasePublic } = await import("@/integrations/supabase/client.server");
          unwrap(
            await supabasePublic
              .from("resources")
              .select("id")
              .eq("id", id)
              .eq("is_active", true)
              .single(),
          );
          const slots = unwrap(await supabasePublic.rpc("get_busy_slots", { _date: date }));
          return (slots ?? []).filter((slot) => slot.resource_id === id);
        });
      },
    },
  },
});
