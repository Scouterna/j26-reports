import { createServerFn } from "@tanstack/react-start";
import { roleForReport } from "#/lib/reports";
import { requireReportRole } from "#/server/auth";
import { withLogging } from "#/server/utils";
import { runStaffPresenceReport, type StaffPresenceFilters } from "./core";

// Re-export the report types so route/UI code can import them without pulling
// the server-only core module (data/cache/node:fs) into the client bundle.
export type {
	DayHeadcount,
	PresencePerson,
	StaffPresenceFilters,
	StaffPresenceResult,
} from "./core";

/** Server-fn entry point for the route loader (auth-gated). */
export const getStaffPresenceReport = createServerFn({ method: "GET" })
	.validator((input: StaffPresenceFilters) => input)
	.handler(({ data }) =>
		withLogging("getStaffPresenceReport", async () => {
			await requireReportRole({ data: roleForReport("staff-presence") });
			return runStaffPresenceReport(data);
		}),
	);
