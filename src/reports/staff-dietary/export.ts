import { createServerFn } from "@tanstack/react-start";
import xlsx from "node-xlsx";
import { roleForReport } from "#/lib/reports";
import { requireReportRole } from "#/server/auth";
import { withLogging } from "#/server/utils";
import {
	runStaffDietaryReport,
	type StaffDietaryFilters,
	type StaffDietaryResult,
} from "./core";

export type ExportFormat = "csv" | "xlsx";

export interface ExportInput {
	filters: StaffDietaryFilters;
	format: ExportFormat;
}

export interface ExportFile {
	filename: string;
	mimeType: string;
	/** file contents, base64-encoded. */
	base64: string;
}

function peopleRows(result: StaffDietaryResult): (string | number)[][] {
	const dietLabels = [...result.allergenLabels, ...result.preferenceLabels];
	const days = result.days;
	const header = [
		"Namn",
		"Deltagartyp",
		"Incheckad",
		"Datum bekräftat",
		"Antal dagar",
		...dietLabels,
		"Övrig kostinfo",
		"Samtycke saknas",
		...days,
	];

	const rows: (string | number)[][] = [header];
	for (const p of result.people) {
		const has = new Set([...p.allergens, ...p.preferences]);
		const present = new Set(p.presentDays);
		rows.push([
			p.name,
			p.populationLabel,
			p.checkedIn ? "Ja" : "Nej",
			p.datesConfirmed ? "Ja" : "",
			p.presentDays.length,
			...dietLabels.map((label) => (has.has(label) ? "Ja" : "")),
			p.other,
			p.consentMissing ? "Ja" : "Nej",
			...days.map((d) => (present.has(d) ? "Ja" : "")),
		]);
	}
	return rows;
}

function perDayRows(result: StaffDietaryResult): (string | number)[][] {
	return [
		["Dag", "Antal närvarande"],
		...result.aggregates.headcountPerDay.map((d) => [d.date, d.count]),
	];
}

function toCsv(rows: (string | number)[][]): string {
	const escapeCell = (cell: string | number) => {
		const s = String(cell);
		return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	// BOM so Excel reads UTF-8 (åäö) correctly.
	return `﻿${rows.map((r) => r.map(escapeCell).join(",")).join("\r\n")}`;
}

/** Build the export file for the current filters, base64-encoded. */
export const exportStaffDietary = createServerFn({ method: "POST" })
	.validator((input: ExportInput) => input)
	.handler(({ data }) =>
		withLogging("exportStaffDietary", async (): Promise<ExportFile> => {
			await requireReportRole({ data: roleForReport("staff-dietary") });
			const result = await runStaffDietaryReport(data.filters);

			if (data.format === "csv") {
				const csv = toCsv(peopleRows(result));
				return {
					filename: "kostrapport.csv",
					mimeType: "text/csv;charset=utf-8",
					base64: Buffer.from(csv, "utf-8").toString("base64"),
				};
			}

			const buffer = xlsx.build([
				{ name: "Personer", data: peopleRows(result), options: {} },
				{ name: "Per dag", data: perDayRows(result), options: {} },
			]);
			return {
				filename: "kostrapport.xlsx",
				mimeType:
					"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
				base64: Buffer.from(buffer).toString("base64"),
			};
		}),
	);
