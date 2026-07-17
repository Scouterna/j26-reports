import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "#/server/auth";
import { getAllPeople, type Person } from "#/server/scoutnet/data";
import { withLogging } from "#/server/utils";

export interface StaffRosterInput {
	/** When true, only people who are currently checked in are returned. */
	onlyCheckedIn?: boolean;
}

export interface StaffRosterResult {
	rows: Person[];
	total: number;
}

/**
 * Proof-of-concept report: a flat roster of confirmed people across every
 * configured Scoutnet project, tagged with their source project, with an
 * optional check-in filter. Exercises the whole pipeline (auth → multi-project
 * fetch → cache → filter → render) without any diet/day logic.
 */
export const getStaffRoster = createServerFn({ method: "GET" })
	.validator((input: StaffRosterInput) => input)
	.handler(({ data }) =>
		withLogging("getStaffRoster", async (): Promise<StaffRosterResult> => {
			await requireUser();

			let rows = await getAllPeople();
			if (data.onlyCheckedIn) {
				rows = rows.filter((p) => p.checkedIn);
			}
			rows.sort((a, b) => a.name.localeCompare(b.name, "sv"));

			return { rows, total: rows.length };
		}),
	);
