import { createServerFn } from "@tanstack/react-start";
import xlsx from "node-xlsx";
import { roleForReport } from "#/lib/reports";
import { requireReportRole } from "#/server/auth";
import { withLogging } from "#/server/utils";
import {
	runStaffPresenceReport,
	type StaffPresenceFilters,
	type StaffPresenceResult,
} from "./core";

export type ExportFormat = "csv" | "xlsx";

export interface ExportInput {
	filters: StaffPresenceFilters;
	format: ExportFormat;
}

export interface ExportFile {
	filename: string;
	mimeType: string;
	/** file contents, base64-encoded. */
	base64: string;
}

function peopleRows(result: StaffPresenceResult): (string | number)[][] {
	const { days } = result;
	const rows: (string | number)[][] = [
		[
			"Medlemsnr",
			"Namn",
			"Deltagartyp",
			"Incheckad",
			"Datum bekräftat",
			"Dagar i urvalet",
			"Dagar totalt",
			...days,
		],
	];
	for (const p of result.people) {
		const present = new Set(p.presentDays);
		rows.push([
			p.memberNo ?? "",
			p.name,
			p.populationLabel,
			p.checkedIn ? "Ja" : "Nej",
			p.datesConfirmed ? "Ja" : "",
			p.presentDays.length,
			p.totalDays,
			...days.map((d) => (present.has(d) ? "Ja" : "")),
		]);
	}
	return rows;
}

function perDayRows(result: StaffPresenceResult): (string | number)[][] {
	const pops = result.populations;
	return [
		["Dag", "Totalt", ...pops.map((p) => p.label)],
		...result.headcountPerDay.map((d) => [
			d.date,
			d.total,
			...pops.map((p) => d.byPopulation[p.key]),
		]),
	];
}

/** Build the export file for the current filters, base64-encoded. */
export const exportStaffPresence = createServerFn({ method: "POST" })
	.validator((input: ExportInput) => input)
	.handler(({ data }) =>
		withLogging("exportStaffPresence", async (): Promise<ExportFile> => {
			await requireReportRole({ data: roleForReport("staff-presence") });
			const result = await runStaffPresenceReport(data.filters);

			if (data.format === "csv") {
				const csv = toCsv(peopleRows(result));
				return {
					filename: "narvarorapport.csv",
					mimeType: "text/csv;charset=utf-8",
					base64: Buffer.from(csv, "utf-8").toString("base64"),
				};
			}

			const buffer = xlsx.build([
				{ name: "Personer", data: peopleRows(result), options: {} },
				{ name: "Per dag", data: perDayRows(result), options: {} },
			]);
			return {
				filename: "narvarorapport.xlsx",
				mimeType:
					"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
				base64: Buffer.from(buffer).toString("base64"),
			};
		}),
	);

function toCsv(rows: (string | number)[][]): string {
	const escapeCell = (cell: string | number) => {
		const s = String(cell);
		return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	// BOM so Excel reads UTF-8 (åäö) correctly.
	return `﻿${rows.map((r) => r.map(escapeCell).join(",")).join("\r\n")}`;
}
