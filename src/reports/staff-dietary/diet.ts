import { type DietSchema, PARTICIPANT_DIET, STAFF_DIET } from "./constants";
import type { ClassifiedPerson } from "./populations";
import { asBool, asText, type QuestionMap } from "./values";

export interface DietInfo {
	/** true when a consent gate exists (leader-staff) and was not given. */
	consentMissing: boolean;
	/** canonical allergen labels. */
	allergens: string[];
	/** canonical preference labels. */
	preferences: string[];
	/** free-text "Annan relevant kostinformation". */
	other: string;
}

/** staff + child answer the staff form; leader-staff answer the participant form. */
function schemaFor(person: ClassifiedPerson): DietSchema {
	return person.population === "leader-staff" ? PARTICIPANT_DIET : STAFF_DIET;
}

export function computeDiet(person: ClassifiedPerson): DietInfo {
	const schema = schemaFor(person);
	const q = person.questions;

	// Consent gate (only leader-staff have one). No consent → hide everything.
	if (schema.consent && !asBool(q[schema.consent])) {
		return { consentMissing: true, allergens: [], preferences: [], other: "" };
	}

	return {
		consentMissing: false,
		allergens: collect(q, schema.allergens, schema.allergenGate),
		preferences: collect(q, schema.preferences, schema.preferenceGate),
		// Free-text shown whenever present — never hide written dietary notes.
		other: asText(q[schema.freeText]),
	};
}

/** Sub-answers only count when the section gate ("I have allergies/…") is set. */
function collect(
	q: QuestionMap,
	map: Record<string, string>,
	gate: string,
): string[] {
	if (!asBool(q[gate])) return [];
	const labels: string[] = [];
	for (const [qid, label] of Object.entries(map)) {
		if (asBool(q[qid])) labels.push(label);
	}
	return labels;
}
