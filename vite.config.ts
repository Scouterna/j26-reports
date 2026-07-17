import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { BASE } from "./src/lib/base.ts";

const config = defineConfig({
	base: BASE,
	plugins: [
		devtools(),
		nitro({ baseURL: BASE, rollupConfig: { external: [/^@sentry\//] } }),
		tsconfigPaths({ projects: ["./tsconfig.json"] }),
		tanstackStart({ router: { basepath: BASE } }),
		viteReact({
			babel: {
				plugins: ["babel-plugin-react-compiler"],
			},
		}),
	],
	server: {
		allowedHosts: ["local.j26.se"],
	},
});

export default config;
