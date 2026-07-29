import { createFileRoute } from "@tanstack/react-router";
import { getCookie } from "@tanstack/react-start/server";
import { verifyAndGetUser } from "#/lib/auth";
import { hasAnyReportRole } from "#/lib/reports";

export const Route = createFileRoute("/api/app-config")({
	server: {
		handlers: {
			GET: async () => {
				const token = getCookie("j26-auth_access-token");
				const user = token ? await verifyAndGetUser(token) : null;

				if (!user || !hasAnyReportRole(user.roles)) {
					return new Response("Unauthorized", { status: 401 });
				}

				return Response.json({
					navigation: [
						{
							type: "page",
							id: "page_reports",
							label: "Specialrapporter",
							icon: "report",
							path: "/_services/reports",
						},
					],
				});
			},
		},
	},
});
