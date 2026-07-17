import type { components } from "@scouterna/scoutnet";
import { cached, fetchedAtOf } from "./cache";
import { normalize, scoutnetGet } from "./client";
import type { ScoutnetProjectConfig } from "./config";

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
