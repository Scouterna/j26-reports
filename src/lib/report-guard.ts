import { redirect } from "@tanstack/react-router";
import type { AppUser } from "#/lib/auth";
import { canReadReport, type ReportSlug } from "#/lib/reports";

/**
 * Route-level guard for a report page. Bounces users without the report's role
 * back to the index, which then explains what they're missing.
 *
 * This only shapes the UI — throwing here stops the loader from running, but the
 * real enforcement is `requireReportRole` inside each report's server fns.
 */
export function guardReport(
	user: AppUser | null | undefined,
	slug: ReportSlug,
): void {
	if (user && canReadReport(user.roles, slug)) return;
	// The unauthenticated case is handled by the _authenticated layout, so a
	// missing user here just means "not allowed to see this page".
	throw redirect({ to: "/", search: { denied: slug } });
}
