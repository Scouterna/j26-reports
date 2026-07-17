import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { BASE } from "./lib/base";
import { PendingReport } from "./lib/pending";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const router = createTanStackRouter({
		routeTree,
		basepath: BASE,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		// Show a pending UI quickly while slow report loaders fetch from Scoutnet.
		defaultPendingComponent: PendingReport,
		defaultPendingMs: 200,
		defaultPendingMinMs: 500,
	});

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
