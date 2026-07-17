/**
 * The base path this app is mounted at on the shared j26 domain.
 * Single source of truth — consumed by vite.config.ts (Vite base, Nitro baseURL,
 * TanStack Start router basepath) and src/router.tsx.
 */
export const BASE = "/_services/reports";
