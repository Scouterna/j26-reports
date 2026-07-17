import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Runtime cache for Scoutnet data.
 *
 * - In-memory only: a `Map` with a TTL and serve-stale-on-error. If a refresh
 *   throws (e.g. Scoutnet is down) we return the last good value rather than
 *   failing the request. Nothing is written to disk at runtime, so no writable
 *   volume is needed and a restarted process simply re-warms on first request.
 * - Dev fixture mode: when `USE_FIXTURES=true`, values are read from committed
 *   `./fixtures/<key>.json` files instead of hitting Scoutnet, so the UI can be
 *   built without live credentials (mirrors j26-info-validation).
 */

const USE_FIXTURES = /^(1|true|yes)$/i.test(process.env.USE_FIXTURES ?? "");
const TTL_MS = Number(process.env.SCOUTNET_CACHE_TTL_MS ?? 15 * 60 * 1000);

interface Entry<T> {
	value: T;
	expiresAt: number;
}

const store = new Map<string, Entry<unknown>>();

async function readFixture<T>(key: string): Promise<T> {
	const file = join("fixtures", `${key}.json`);
	const contents = await readFile(file, "utf-8");
	return JSON.parse(contents) as T;
}

/**
 * Return the cached value for `key`, or produce a fresh one via `fetcher`.
 * On fetch failure, falls back to the last good (stale) value if one exists.
 */
export async function cached<T>(
	key: string,
	fetcher: () => Promise<T>,
): Promise<T> {
	if (USE_FIXTURES) {
		return readFixture<T>(key);
	}

	const now = Date.now();
	const existing = store.get(key) as Entry<T> | undefined;
	if (existing && existing.expiresAt > now) {
		return existing.value;
	}

	try {
		const value = await fetcher();
		store.set(key, { value, expiresAt: now + TTL_MS });
		return value;
	} catch (err) {
		if (existing) {
			console.warn(
				`[scoutnet] refresh for "${key}" failed, serving stale value:`,
				err,
			);
			return existing.value;
		}
		throw err;
	}
}

/** Clear the whole cache (used by the manual refresh endpoint). */
export function clearCache(): void {
	store.clear();
}
