import {
	ALL_DAYS,
	type IsoDate,
	POPULATION_LABELS,
	type PopulationKind,
	Q_STAFF_DATES_CONFIRMED,
} from "#/reports/shared/camp";
import { loadStaffPeople } from "#/reports/shared/people";
import { computePresentDays } from "#/reports/shared/presence";
import { asBool } from "#/reports/shared/values";
import { ALLERGEN_LABELS, PREFERENCE_LABELS } from "./constants";
import { computeDiet } from "./diet";

export interface DietaryPerson {
	memberNo: number | null;
	name: string;
	population: PopulationKind;
	populationLabel: string;
	checkedIn: boolean;
	/** Staff only: "Jag har dubbelkollat att ovan datum stämmer…" (Q111761). */
	datesConfirmed: boolean;
	presentDays: IsoDate[];
	consentMissing: boolean;
	allergens: string[];
	preferences: string[];
	other: string;
}

export interface StaffDietaryFilters {
	onlyCheckedIn?: boolean;
	/** empty/undefined → all populations. */
	populations?: PopulationKind[];
	/** inclusive day range; present on any day within it. */
	dayFrom?: IsoDate;
	dayTo?: IsoDate;
	/** canonical allergen or preference label (currently no UI control). */
	diet?: string;
	/** staff must have confirmed their dates (Q111761); other populations unaffected. */
	staffDatesConfirmed?: boolean;
}

export interface LabelCount {
	label: string;
	count: number;
}

export interface DietaryAggregates {
	scopeLabel: string;
	totalPeople: number;
	headcountPerDay: { date: IsoDate; count: number }[];
	allergenCounts: LabelCount[];
	preferenceCounts: LabelCount[];
}

export interface StaffDietaryResult {
	people: DietaryPerson[];
	aggregates: DietaryAggregates;
	days: IsoDate[];
	populations: { key: PopulationKind; label: string }[];
	allergenLabels: string[];
	preferenceLabels: string[];
	totalBeforeFilters: number;
	/** ISO time the underlying Scoutnet data was last fetched (oldest project). */
	dataFetchedAt: string | null;
}

function matchesFilters(
	person: DietaryPerson,
	filters: StaffDietaryFilters,
): boolean {
	if (filters.onlyCheckedIn && !person.checkedIn) return false;
	// undefined = all populations; a provided array (even empty) selects exactly
	// those — so deselecting every type yields an empty result.
	if (filters.populations && !filters.populations.includes(person.population)) {
		return false;
	}
	if (filters.dayFrom || filters.dayTo) {
		const { dayFrom: from, dayTo: to } = filters;
		const inRange = (d: IsoDate) => (!from || d >= from) && (!to || d <= to);
		if (!person.presentDays.some(inRange)) return false;
	}
	if (filters.diet) {
		const diet = [...person.allergens, ...person.preferences];
		if (!diet.includes(filters.diet)) return false;
	}
	// Staff-only: exclude staff who haven't confirmed their dates.
	if (
		filters.staffDatesConfirmed &&
		person.population === "staff" &&
		!person.datesConfirmed
	) {
		return false;
	}
	return true;
}

function buildAggregates(
	people: DietaryPerson[],
	filters: StaffDietaryFilters,
): DietaryAggregates {
	// Per-day headcount reflects the selected day range (all days when none set).
	const { dayFrom: from, dayTo: to } = filters;
	const scopeDays = ALL_DAYS.filter(
		(d) => (!from || d >= from) && (!to || d <= to),
	);
	const headcountPerDay = scopeDays.map((date) => ({
		date,
		count: people.filter((p) => p.presentDays.includes(date)).length,
	}));

	const countLabels = (
		labels: string[],
		pick: (p: DietaryPerson) => string[],
	) =>
		labels.map((label) => ({
			label,
			count: people.filter((p) => pick(p).includes(label)).length,
		}));

	const scopeLabel =
		filters.dayFrom || filters.dayTo
			? `${filters.dayFrom ?? "start"} – ${filters.dayTo ?? "slut"}`
			: "hela lägret";

	return {
		scopeLabel,
		totalPeople: people.length,
		headcountPerDay,
		allergenCounts: countLabels(ALLERGEN_LABELS, (p) => p.allergens),
		preferenceCounts: countLabels(PREFERENCE_LABELS, (p) => p.preferences),
	};
}

/**
 * Core report: not a server fn, so both the route loader and the export
 * handler can call it. Callers are responsible for the auth check.
 */
export async function runStaffDietaryReport(
	filters: StaffDietaryFilters,
): Promise<StaffDietaryResult> {
	const { people: classified, dataFetchedAt } = await loadStaffPeople();

	const all: DietaryPerson[] = classified.map((person) => {
		const diet = computeDiet(person);
		return {
			memberNo: person.memberNo,
			name: person.name,
			population: person.population,
			populationLabel: POPULATION_LABELS[person.population],
			checkedIn: person.checkedIn,
			datesConfirmed: asBool(person.questions[Q_STAFF_DATES_CONFIRMED]),
			presentDays: computePresentDays(person),
			consentMissing: diet.consentMissing,
			allergens: diet.allergens,
			preferences: diet.preferences,
			other: diet.other,
		};
	});

	const people = all
		.filter((p) => matchesFilters(p, filters))
		.sort((a, b) => a.name.localeCompare(b.name, "sv"));

	return {
		people,
		aggregates: buildAggregates(people, filters),
		days: ALL_DAYS,
		populations: (Object.keys(POPULATION_LABELS) as PopulationKind[]).map(
			(key) => ({ key, label: POPULATION_LABELS[key] }),
		),
		allergenLabels: ALLERGEN_LABELS,
		preferenceLabels: PREFERENCE_LABELS,
		totalBeforeFilters: all.length,
		dataFetchedAt:
			dataFetchedAt != null ? new Date(dataFetchedAt).toISOString() : null,
	};
}
