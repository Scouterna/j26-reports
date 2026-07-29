/**
 * The report registry — one entry per report, and the single source of truth for
 * which Keycloak role guards it.
 *
 * Each report has its own role on the `j26-reports` client (read from
 * `resource_access["j26-reports"].roles`); there is no blanket role, so access to
 * one report never implies access to another. The roles must exist in Keycloak
 * and be assigned before anyone can open a report — see README.
 *
 * Roles are named after the subject, not the route slug: `diet:read` predates
 * this registry and is already assigned in Keycloak, so it stays as-is rather
 * than being renamed to match `staff-dietary`.
 *
 * Client-safe: imported by the index page and route guards, so it must not pull
 * in anything server-only.
 */

export type ReportSlug = "staff-dietary" | "staff-presence";

/** Every role this app recognises — a typo'd role name can't type-check. */
export type ReportRole = "diet:read" | "presence:read";

export interface ReportMeta {
	slug: ReportSlug;
	title: string;
	description: string;
	/** Route path, relative to the app mount. */
	to: string;
	/** Client role on `j26-reports` required to open the report. */
	role: ReportRole;
}

export const REPORTS: ReportMeta[] = [
	{
		slug: "staff-dietary",
		title: "Kostrapport funktionärer",
		description:
			"Kostinformation per dag för funktionärer, ledarfunktionärer och medföljande barn.",
		to: "/reports/staff-dietary",
		role: "diet:read",
	},
	{
		slug: "staff-presence",
		title: "Närvaro per dag",
		description:
			"Antal funktionärer, ledarfunktionärer och medföljande barn per dag – med medlemsnummer och namn.",
		to: "/reports/staff-presence",
		role: "presence:read",
	},
];

export function reportBySlug(slug: ReportSlug): ReportMeta {
	const report = REPORTS.find((r) => r.slug === slug);
	// Unreachable while ReportSlug and REPORTS agree — a typo'd slug would
	// otherwise silently become an unguarded report.
	if (!report) throw new Error(`Unknown report slug: ${slug}`);
	return report;
}

/** The role that guards a report. Use this, never a hardcoded role string. */
export function roleForReport(slug: ReportSlug): ReportRole {
	return reportBySlug(slug).role;
}

export function canReadReport(roles: string[], slug: ReportSlug): boolean {
	return roles.includes(roleForReport(slug));
}

/** The reports this set of roles may open, in registry order. */
export function readableReports(roles: string[]): ReportMeta[] {
	return REPORTS.filter((r) => roles.includes(r.role));
}

/**
 * True when the user may open at least one report. Gates the things that are
 * per-app rather than per-report: the cache refresh endpoint and the app-config
 * navigation entry.
 */
export function hasAnyReportRole(roles: string[]): boolean {
	return REPORTS.some((r) => roles.includes(r.role));
}
