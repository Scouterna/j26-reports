import {
	CHILD_DAYS,
	type IsoDate,
	LEADER_DAYS,
	PERIODS,
	Q_CHILD_DAYS,
	Q_STAFF_PERIODS,
} from "./constants";
import type { ClassifiedPerson } from "./populations";
import { asBool, asOptionIds, type QuestionMap } from "./values";

/** ISO dates the person is present on the camp site, sorted ascending. */
export function computePresentDays(person: ClassifiedPerson): IsoDate[] {
	switch (person.population) {
		case "leader-staff":
			return [...LEADER_DAYS];
		case "child":
			return childDays(person.questions);
		case "staff":
			return staffDays(person.questions);
	}
}

/** Children pick their attend-days directly (positive selection) in Q91058. */
function childDays(q: QuestionMap): IsoDate[] {
	const days = asOptionIds(q[Q_CHILD_DAYS])
		.map((id) => CHILD_DAYS[id])
		.filter((d): d is IsoDate => Boolean(d));
	return unique(days).sort();
}

/**
 * Staff presence = union of selected-period day-sets, minus the union of
 * excluded days across those periods (only when the period's "can't attend all"
 * checkbox is set). A boundary day (22 Jul / 3 Aug) excluded in either adjoining
 * period is therefore removed; an empty exclusion list removes nothing.
 */
function staffDays(q: QuestionMap): IsoDate[] {
	const selected = new Set(asOptionIds(q[Q_STAFF_PERIODS]));
	const present = new Set<IsoDate>();
	const excluded = new Set<IsoDate>();

	for (const period of PERIODS) {
		if (!selected.has(period.selectOptionId)) continue;
		for (const date of Object.values(period.days)) present.add(date);
		if (asBool(q[period.cantAttendAllQ])) {
			for (const optId of asOptionIds(q[period.absenceQ])) {
				const date = period.days[optId];
				if (date) excluded.add(date);
			}
		}
	}

	return [...present].filter((d) => !excluded.has(d)).sort();
}

function unique(arr: IsoDate[]): IsoDate[] {
	return [...new Set(arr)];
}
