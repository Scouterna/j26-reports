import { createServerFn } from "@tanstack/react-start";
import { roleForReport } from "#/lib/reports";
import { requireReportRole } from "#/server/auth";
import { withLogging } from "#/server/utils";
import { runStaffDietaryReport, type StaffDietaryFilters } from "./core";

// Re-export the report types so route/UI code can import them without pulling
// the server-only core module (data/cache/node:fs) into the client bundle.
export type {
	DietaryAggregates,
	DietaryPerson,
	LabelCount,
	StaffDietaryFilters,
	StaffDietaryResult,
} from "./core";

/** Server-fn entry point for the route loader (auth-gated). */
export const getStaffDietaryReport = createServerFn({ method: "GET" })
	.validator((input: StaffDietaryFilters) => input)
	.handler(({ data }) =>
		withLogging("getStaffDietaryReport", async () => {
			await requireReportRole({ data: roleForReport("staff-dietary") });
			return runStaffDietaryReport(data);
		}),
	);
