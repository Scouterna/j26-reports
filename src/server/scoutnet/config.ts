/**
 * Scoutnet project configuration.
 *
 * This is a purpose-built tool with a fixed, known set of projects: people are
 * read from a dedicated staff/funktionär project AND from the participants
 * project (some staff are registered through their scout group). The two are
 * not interchangeable — the report logic branches on which population a person
 * belongs to — so they are named explicitly in code and configured with flat
 * per-project env vars (mirroring j26-info-validation's GROUPS_* convention)
 * rather than an opaque JSON array.
 */

export type ProjectKind = "staff" | "participants";

export interface ScoutnetProjectConfig {
	/** Scoutnet project (resource) id. */
	id: number;
	/** Human-readable label, shown in reports to identify the source. */
	name: string;
	/** Which population this project holds. */
	kind: ProjectKind;
	/** API key for the participants (member) endpoint. */
	memberKey: string;
	/** API key for the questions endpoint (optional; needed for form answers). */
	questionKey?: string;
	/** API key for the groups endpoint (optional; only for grouped projects). */
	groupKey?: string;
}

function required(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing required env var: ${name}`);
	}
	return value;
}

function requiredProjectId(name: string): number {
	const raw = required(name);
	const id = Number(raw);
	if (!Number.isInteger(id) || id <= 0) {
		throw new Error(
			`Env var ${name} must be a positive integer project id (got "${raw}").`,
		);
	}
	return id;
}

interface Projects {
	staff: ScoutnetProjectConfig;
	participants: ScoutnetProjectConfig;
}

let cached: Projects | undefined;

function getProjects(): Projects {
	if (cached) return cached;
	cached = {
		staff: {
			id: requiredProjectId("STAFF_PROJECT_ID"),
			name: "Funktionärer",
			kind: "staff",
			memberKey: required("STAFF_MEMBER_KEY"),
			questionKey: process.env.STAFF_QUESTION_KEY,
		},
		participants: {
			id: requiredProjectId("PARTICIPANTS_PROJECT_ID"),
			name: "Deltagare",
			kind: "participants",
			memberKey: required("PARTICIPANTS_MEMBER_KEY"),
			questionKey: process.env.PARTICIPANTS_QUESTION_KEY,
			groupKey: process.env.PARTICIPANTS_GROUP_KEY,
		},
	};
	return cached;
}

/** The dedicated staff / funktionär project. */
export function getStaffProject(): ScoutnetProjectConfig {
	return getProjects().staff;
}

/** The participants (deltagare) project — also holds some attending staff. */
export function getParticipantsProject(): ScoutnetProjectConfig {
	return getProjects().participants;
}

/** All projects people are read from, in a stable order. */
export function getAllProjects(): ScoutnetProjectConfig[] {
	const { staff, participants } = getProjects();
	return [staff, participants];
}
