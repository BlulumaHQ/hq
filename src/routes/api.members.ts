import { createFileRoute } from "@tanstack/react-router";
import { runMembers, type MembersAction } from "@/lib/members-server";

export const Route = createFileRoute("/api/members")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization") ?? "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (!token) return new Response("Unauthorized", { status: 401 });
        let action: MembersAction;
        try {
          action = (await request.json()) as MembersAction;
          if (!action || typeof action.kind !== "string") throw new Error("bad");
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        try {
          return Response.json(await runMembers(token, action));
        } catch (e) {
          if (e instanceof Response) return e;
          console.error(e);
          return Response.json({ error: "server" }, { status: 500 });
        }
      },
    },
  },
});
