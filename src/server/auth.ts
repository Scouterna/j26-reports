import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { type AppUser, verifyAndGetUser } from "#/lib/auth";
import type { ReportRole } from "#/lib/reports";

export const getUser = createServerFn({ method: "GET" }).handler(
	async (): Promise<AppUser | null> => {
		const token = getCookie("j26-auth_access-token");
		if (!token) return null;
		return verifyAndGetUser(token);
	},
);

/** Returns the user, distinguishing "no token" (anonymous) from "bad token" (unauthorized). */
export const getUserStatus = createServerFn({ method: "GET" }).handler(
	async (): Promise<{ user: AppUser | null; tokenPresent: boolean }> => {
		const token = getCookie("j26-auth_access-token");
		if (!token) return { user: null, tokenPresent: false };
		const user = await verifyAndGetUser(token);
		return { user, tokenPresent: true };
	},
);

export const requireUser = createServerFn({ method: "GET" }).handler(
	async (): Promise<AppUser> => {
		const token = getCookie("j26-auth_access-token");
		if (!token) throw new Response("Unauthorized", { status: 401 });
		const user = await verifyAndGetUser(token);
		if (!user) throw new Response("Forbidden", { status: 403 });
		return user;
	},
);

/**
 * Guard for a single report: the user must hold that report's own role. This is
 * the real access check — the route guard only decides what the UI shows, so
 * every report server fn (report + export) must call this first.
 *
 * Pass the role via `roleForReport(slug)`, never a literal.
 */
export const requireReportRole = createServerFn({ method: "GET" })
	.validator((role: ReportRole) => role)
	.handler(async ({ data: role }): Promise<AppUser> => {
		const user = await requireUser();
		if (!user.roles.includes(role)) {
			throw new Response("Forbidden", { status: 403 });
		}
		return user;
	});
