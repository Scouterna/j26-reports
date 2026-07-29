/**
 * Raw Scoutnet answer values are loosely typed: multiselect answers come back
 * as arrays of option-id strings (`["61773","61774"]`), booleans as `"0"`/`"1"`,
 * single-choice as an option-id string, and text as a string. The generated API
 * type declares `questions` as `Record<string, string | null>`, which is wrong
 * for multiselects — so we read defensively here.
 */

export type QuestionValue = string | string[] | number | null | undefined;
export type QuestionMap = Record<string, QuestionValue>;

/** Selected option ids of a multiselect answer. */
export function asOptionIds(v: QuestionValue): string[] {
	if (Array.isArray(v)) return v.map(String).filter(Boolean);
	if (typeof v === "string" && v !== "") return [v];
	return [];
}

/** A checkbox / boolean answer that is affirmatively checked. */
export function asBool(v: QuestionValue): boolean {
	return v === "1" || v === 1;
}

/** A free-text answer, trimmed. */
export function asText(v: QuestionValue): string {
	return typeof v === "string" ? v.trim() : "";
}
