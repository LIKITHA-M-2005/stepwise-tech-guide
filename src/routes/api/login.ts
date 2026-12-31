import { createFileRoute } from "@tanstack/react-router";
import { usernameSchema } from "@/lib/campus";

/** Turns a demo username into its sign-in email. It never sees or checks the typed password. */
export const Route = createFileRoute("/api/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { readBody, respond } = await import("@/lib/api.server");
        return respond(async () => {
          const { username } = await readBody(request, usernameSchema);
          const { prepareAccount } = await import("@/lib/accounts.server");
          return prepareAccount(username);
        });
      },
    },
  },
});
