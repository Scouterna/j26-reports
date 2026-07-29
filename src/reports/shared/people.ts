import {
	getParticipantsProject,
	getStaffProject,
} from "#/server/scoutnet/config";
import { getParticipants } from "#/server/scoutnet/data";
import {
	type ClassifiedPerson,
	classifyParticipantsProject,
	classifyStaffProject,
	dedupe,
	toClassified,
} from "./populations";

export interface LoadedPeople {
	people: ClassifiedPerson[];
	/** Epoch ms the underlying Scoutnet data was fetched (oldest project). */
	dataFetchedAt: number | null;
}

/**
 * Fetch, classify and dedupe every staff-side person across both projects.
 * Server-only (pulls in the data/cache layer) — reach it through a server fn or
 * a report's `core.ts`, never from a client-imported module.
 */
export async function loadStaffPeople(): Promise<LoadedPeople> {
	const [staff, participants] = await Promise.all([
		getParticipants(getStaffProject()),
		getParticipants(getParticipantsProject()),
	]);

	const classified: ClassifiedPerson[] = [];
	for (const p of staff.participants) {
		const pop = classifyStaffProject(p);
		if (pop) classified.push(toClassified(p, pop));
	}
	for (const p of participants.participants) {
		const pop = classifyParticipantsProject(p);
		if (pop) classified.push(toClassified(p, pop));
	}

	// A report is only as fresh as its oldest source project.
	const times = [staff.fetchedAt, participants.fetchedAt].filter(
		(n): n is number => n != null,
	);
	const dataFetchedAt = times.length ? Math.min(...times) : null;

	return { people: dedupe(classified), dataFetchedAt };
}
