import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { verifyAndGetUser } from "#/lib/auth";
import { hasAnyReportRole } from "#/lib/reports";
import { clearCache } from "#/server/scoutnet/cache";

/**
 * Manually clear the in-memory Scoutnet cache. The next request re-fetches
 * fresh data. The cache is shared by every report, so this requires access to at
 * least one of them.
 */
export const Route = createFileRoute("/api/refresh")({
	server: {
		handlers: {
			POST: async () => {
				const token = getCookie("j26-auth_access-token");
				const user = token ? await verifyAndGetUser(token) : null;

				if (!user || !hasAnyReportRole(user.roles)) {
					return new Response("Unauthorized", { status: 401 });
				}

				clearCache();
				return Response.json({ ok: true });
			},
		},
	},
});
