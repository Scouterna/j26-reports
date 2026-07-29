import {
	ALL_DAYS,
	type IsoDate,
	POPULATION_LABELS,
	POPULATION_PRIORITY,
	type PopulationKind,
	Q_STAFF_DATES_CONFIRMED,
} from "#/reports/shared/camp";
import { loadStaffPeople } from "#/reports/shared/people";
import { computePresentDays } from "#/reports/shared/presence";
import { asBool } from "#/reports/shared/values";

export interface PresencePerson {
	memberNo: number | null;
	name: string;
	population: PopulationKind;
	populationLabel: string;
	checkedIn: boolean;
	/** Staff only: "Jag har dubbelkollat att ovan datum stämmer…" (Q111761). */
	datesConfirmed: boolean;
	/** Present days within the selected range (the columns the report shows). */
	presentDays: IsoDate[];
	/** Present days across the whole camp, regardless of the selected range. */
	totalDays: number;
}

export interface StaffPresenceFilters {
	onlyCheckedIn?: boolean;
	/** empty/undefined → all populations. */
	populations?: PopulationKind[];
	/** inclusive day range; a person is listed if present on any day within it. */
	dayFrom?: IsoDate;
	dayTo?: IsoDate;
	/** staff must have confirmed their dates (Q111761); other populations unaffected. */
	staffDatesConfirmed?: boolean;
}

export interface DayHeadcount {
	date: IsoDate;
	total: number;
	/** Per-population headcount, same key order as `populations`. */
	byPopulation: Record<PopulationKind, number>;
}

export interface StaffPresenceResult {
	people: PresencePerson[];
	/** The days in the selected range — the day columns and summary rows. */
	days: IsoDate[];
	headcountPerDay: DayHeadcount[];
	/** Highest single-day headcount in the range (peak staffing). */
	peak: DayHeadcount | null;
	/** Total person-days in the range — the number to size catering/logistics on. */
	personDays: number;
	scopeLabel: string;
	populations: { key: PopulationKind; label: string }[];
	totalBeforeFilters: number;
	/** ISO time the underlying Scoutnet data was last fetched (oldest project). */
	dataFetchedAt: string | null;
}

function emptyByPopulation(): Record<PopulationKind, number> {
	return { staff: 0, "leader-staff": 0, child: 0 };
}

/**
 * Core report: not a server fn, so both the route loader and the export handler
 * can call it. Callers are responsible for the auth check.
 */
export async function runStaffPresenceReport(
	filters: StaffPresenceFilters,
): Promise<StaffPresenceResult> {
	const { people: classified, dataFetchedAt } = await loadStaffPeople();

	const { dayFrom: from, dayTo: to } = filters;
	const days = ALL_DAYS.filter((d) => (!from || d >= from) && (!to || d <= to));
	const inScope = new Set(days);

	const all: PresencePerson[] = classified.map((person) => {
		const present = computePresentDays(person);
		return {
			memberNo: person.memberNo,
			name: person.name,
			population: person.population,
			populationLabel: POPULATION_LABELS[person.population],
			checkedIn: person.checkedIn,
			datesConfirmed: asBool(person.questions[Q_STAFF_DATES_CONFIRMED]),
			presentDays: present.filter((d) => inScope.has(d)),
			totalDays: present.length,
		};
	});

	const people = all
		.filter((p) => {
			if (filters.onlyCheckedIn && !p.checkedIn) return false;
			// undefined = all populations; a provided array (even empty) selects
			// exactly those — so deselecting every type yields an empty result.
			if (filters.populations && !filters.populations.includes(p.population)) {
				return false;
			}
			// Present on at least one day of the selected range.
			if (p.presentDays.length === 0) return false;
			if (
				filters.staffDatesConfirmed &&
				p.population === "staff" &&
				!p.datesConfirmed
			) {
				return false;
			}
			return true;
		})
		.sort((a, b) => a.name.localeCompare(b.name, "sv"));

	const headcountPerDay: DayHeadcount[] = days.map((date) => ({
		date,
		total: 0,
		byPopulation: emptyByPopulation(),
	}));
	const dayIndex = new Map(days.map((d, i) => [d, i]));
	for (const person of people) {
		for (const d of person.presentDays) {
			const i = dayIndex.get(d);
			if (i === undefined) continue;
			headcountPerDay[i].total += 1;
			headcountPerDay[i].byPopulation[person.population] += 1;
		}
	}

	const peak = headcountPerDay.reduce<DayHeadcount | null>(
		(best, d) => (!best || d.total > best.total ? d : best),
		null,
	);

	return {
		people,
		days,
		headcountPerDay,
		peak,
		personDays: headcountPerDay.reduce((sum, d) => sum + d.total, 0),
		scopeLabel:
			from || to ? `${from ?? "start"} – ${to ?? "slut"}` : "hela lägret",
		populations: POPULATION_PRIORITY.map((key) => ({
			key,
			label: POPULATION_LABELS[key],
		})),
		totalBeforeFilters: all.length,
		dataFetchedAt:
			dataFetchedAt != null ? new Date(dataFetchedAt).toISOString() : null,
	};
}
