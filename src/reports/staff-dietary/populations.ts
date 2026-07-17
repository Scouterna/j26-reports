import type { Participant } from "#/server/scoutnet/data";
import {
	FEE_CHILD,
	FEE_LEADER,
	FEE_STAFF,
	POPULATION_PRIORITY,
	type PopulationKind,
	Q_LEADER_CHECKBOX,
} from "./constants";
import { asBool, type QuestionMap } from "./values";

export interface ClassifiedPerson {
	memberNo: number | null;
	name: string;
	population: PopulationKind;
	checkedIn: boolean;
	attended: boolean;
	questions: QuestionMap;
}

function fullName(p: Participant): string {
	const name = [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
	return name || "Okänd";
}

function questions(p: Participant): QuestionMap {
	return (p.questions ?? {}) as unknown as QuestionMap;
}

/** Staff-project population, or null to ignore (e.g. guests, fee 32810). */
export function classifyStaffProject(p: Participant): PopulationKind | null {
	if (p.fee_id === FEE_STAFF) return "staff";
	if (p.fee_id === FEE_CHILD) return "child";
	return null;
}

/**
 * Participants-project person is "leader-staff" if flagged by fee OR the
 * "Ledarfunktionär under lägerveckan" checkbox (they may have either/both).
 * Everyone else in the participants project is out of scope for this report.
 */
export function classifyParticipantsProject(
	p: Participant,
): PopulationKind | null {
	const isLeader =
		p.fee_id === FEE_LEADER || asBool(questions(p)[Q_LEADER_CHECKBOX]);
	return isLeader ? "leader-staff" : null;
}

export function toClassified(
	p: Participant,
	population: PopulationKind,
): ClassifiedPerson {
	return {
		memberNo: p.member_no ?? null,
		name: fullName(p),
		population,
		checkedIn: Boolean(p.checked_in),
		attended: Boolean(p.attended),
		questions: questions(p),
	};
}

/**
 * Merge duplicate people (same member_no across projects, or leader-staff by
 * both signals) keeping the highest-priority population: staff > leader > child.
 * Records with no member_no are kept as-is (never merged).
 */
export function dedupe(people: ClassifiedPerson[]): ClassifiedPerson[] {
	const rank = (k: PopulationKind) => POPULATION_PRIORITY.indexOf(k);
	const byMember = new Map<number, ClassifiedPerson>();
	const noId: ClassifiedPerson[] = [];

	for (const person of people) {
		if (person.memberNo == null) {
			noId.push(person);
			continue;
		}
		const existing = byMember.get(person.memberNo);
		if (!existing || rank(person.population) < rank(existing.population)) {
			byMember.set(person.memberNo, person);
		}
	}
	return [...byMember.values(), ...noId];
}
