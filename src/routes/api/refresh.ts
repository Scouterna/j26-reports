import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { verifyAndGetUser } from "#/lib/auth";
import { clearCache } from "#/server/scoutnet/cache";

/**
 * Manually clear the in-memory Scoutnet cache. The next request re-fetches
 * fresh data. Requires an authenticated user with at least one role.
 */
export const Route = createFileRoute("/api/refresh")({
	server: {
		handlers: {
			POST: async () => {
				const token = getCookie("j26-auth_access-token");
				const user = token ? await verifyAndGetUser(token) : null;

				if (!user || user.roles.length === 0) {
					return new Response("Unauthorized", { status: 401 });
				}

				clearCache();
				return Response.json({ ok: true });
			},
		},
	},
});
