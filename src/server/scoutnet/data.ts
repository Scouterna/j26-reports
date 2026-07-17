import type { components } from "@scouterna/scoutnet";
import { cached, fetchedAtOf } from "./cache";
import { normalize, scoutnetGet } from "./client";
import { getAllProjects, type ScoutnetProjectConfig } from "./config";

export type Participant = components["schemas"]["project_member"];

interface ParticipantsResponse {
	participants?: Record<string, Participant> | unknown[] | null;
	labels?: {
		project_fee?: Record<string, string> | unknown[] | null;
	} | null;
}

interface ProjectParticipants {
	/** Confirmed, non-cancelled participants. */
	participants: Participant[];
	/** fee_id -> human-readable fee label. */
	feeLabels: Record<string, string>;
	/** When this project's data was last fetched from Scoutnet (epoch ms). */
	fetchedAt: number | null;
}

/** Fetch (and cache) the confirmed participants + fee labels for one project. */
export async function getParticipants(
	project: ScoutnetProjectConfig,
): Promise<ProjectParticipants> {
	const key = `participants-${project.id}`;
	const data = await cached(key, () =>
		scoutnetGet<ParticipantsResponse>(
			"/project/get/participants",
			project.id,
			project.memberKey,
		),
	);

	const map = normalize(data.participants) ?? {};
	const participants = Object.values(map).filter(
		(p) => !p.cancelled && p.confirmed,
	);
	const feeLabels = normalize(data.labels?.project_fee) ?? {};

	return { participants, feeLabels, fetchedAt: fetchedAtOf(key) ?? null };
}

/** A single person as surfaced across all configured projects. */
export interface Person {
	memberNo: number | null;
	name: string;
	/** Source project display name (e.g. "Funktionärer"). */
	sourceProject: string;
	/** Which population the source project holds. */
	projectKind: ScoutnetProjectConfig["kind"];
	/** Resolved fee/role label. */
	fee: string;
	checkedIn: boolean;
	attended: boolean;
}

function toPerson(
	p: Participant,
	project: ScoutnetProjectConfig,
	feeLabels: Record<string, string>,
): Person {
	const name = [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
	const feeKey = p.fee_id != null ? String(p.fee_id) : "";
	return {
		memberNo: p.member_no ?? null,
		name: name || "Okänd",
		sourceProject: project.name,
		projectKind: project.kind,
		fee: feeLabels[feeKey] ?? feeKey,
		checkedIn: Boolean(p.checked_in),
		attended: Boolean(p.attended),
	};
}

/**
 * Fetch confirmed people across every configured project, each row tagged with
 * its source project. Projects are fetched in parallel.
 */
export async function getAllPeople(): Promise<Person[]> {
	const projects = getAllProjects();
	const perProject = await Promise.all(
		projects.map(async (project) => {
			const { participants, feeLabels } = await getParticipants(project);
			return participants.map((p) => toPerson(p, project, feeLabels));
		}),
	);
	return perProject.flat();
}
