import {
	createAuthorizationHeader,
	createClient,
	type ScoutnetClient,
} from "@scouterna/scoutnet";

// Base URL matches j26-info-validation. Auth is HTTP Basic, built per-request
// from `resourceId:key` by createAuthorizationHeader.
const client: ScoutnetClient = createClient({
	baseUrl: "https://scoutnet.se/api",
});

/**
 * Scoutnet frequently returns `[]` (an empty array) where a keyed object is
 * expected when there is no data. Normalize those away to `null` so callers can
 * safely treat the value as an object map.
 */
export function normalize<TVal>(
	val: TVal | unknown[] | null | undefined,
): TVal | null {
	if (!val || Array.isArray(val)) {
		return null;
	}
	return val;
}

type ScoutnetPath = Parameters<ScoutnetClient["GET"]>[0];

/**
 * Perform an authenticated GET against a Scoutnet project endpoint and return
 * the unwrapped `data`, throwing on transport/API errors.
 */
export async function scoutnetGet<T>(
	path: ScoutnetPath,
	resourceId: number | string,
	key: string,
): Promise<T> {
	const { data, error, response } = await client.GET(path, {
		headers: {
			Authorization: createAuthorizationHeader({ resourceId, key }),
		},
	});

	if (!response.ok || error !== undefined) {
		// Surface the HTTP status — the parsed error body is often empty (`{}`),
		// so status is the real signal: 401/403 → bad resourceId/key, 404 → bad
		// path/project, 5xx → Scoutnet issue.
		let detail = "";
		try {
			detail = typeof error === "string" ? error : JSON.stringify(error);
		} catch {
			detail = String(error);
		}
		if (!detail || detail === "{}" || detail === "undefined") detail = "";
		throw new Error(
			`Scoutnet GET ${path} failed: HTTP ${response.status} ${response.statusText}${
				detail ? ` — ${detail}` : ""
			}`,
		);
	}

	return data as T;
}
