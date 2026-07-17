import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Runtime cache for Scoutnet data.
 *
 * - In-memory only, stale-while-revalidate: once a value exists it is served
 *   instantly; when it is older than the TTL a refresh runs in the background
 *   and the stale value is returned meanwhile. So only the very first request
 *   per key ever blocks on Scoutnet (the participants project is ~17k people
 *   and takes ~15s to fetch). Nothing is written to disk at runtime.
 * - Dev fixture mode: when `USE_FIXTURES=true`, values are read from committed
 *   `./fixtures/<key>.json` files instead of hitting Scoutnet.
 */

const USE_FIXTURES = /^(1|true|yes)$/i.test(process.env.USE_FIXTURES ?? "");
const TTL_MS = Number(process.env.SCOUTNET_CACHE_TTL_MS ?? 15 * 60 * 1000);

interface Entry<T> {
	value: T;
	expiresAt: number;
	fetchedAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

async function readFixture<T>(key: string): Promise<T> {
	const file = join("fixtures", `${key}.json`);
	const contents = await readFile(file, "utf-8");
	return JSON.parse(contents) as T;
}

/** Fetch fresh, store it, and de-duplicate concurrent refreshes of the same key. */
function refresh<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
	const running = inFlight.get(key) as Promise<T> | undefined;
	if (running) return running;

	const p = fetcher()
		.then((value) => {
			const now = Date.now();
			store.set(key, { value, expiresAt: now + TTL_MS, fetchedAt: now });
			return value;
		})
		.finally(() => inFlight.delete(key));

	inFlight.set(key, p);
	return p;
}

/** When the cached value for `key` was last fetched (epoch ms), if present. */
export function fetchedAtOf(key: string): number | undefined {
	return store.get(key)?.fetchedAt;
}

/**
 * Return the cached value for `key`. Serves a stale value immediately while
 * refreshing in the background; only blocks when there is no value yet.
 */
export async function cached<T>(
	key: string,
	fetcher: () => Promise<T>,
): Promise<T> {
	if (USE_FIXTURES) {
		return readFixture<T>(key);
	}

	const existing = store.get(key) as Entry<T> | undefined;
	if (existing) {
		if (existing.expiresAt <= Date.now()) {
			// Stale: kick off a background refresh, keep serving the old value.
			refresh(key, fetcher).catch((err) =>
				console.warn(`[scoutnet] background refresh for "${key}" failed:`, err),
			);
		}
		return existing.value;
	}

	// No value yet — must block on the first fetch.
	return refresh(key, fetcher);
}

/** Clear the whole cache (used by the manual refresh endpoint). */
export function clearCache(): void {
	store.clear();
}
