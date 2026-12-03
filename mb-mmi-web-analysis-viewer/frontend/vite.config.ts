/// <reference types="vitest" />

import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

import * as child from "node:child_process";

// GUI GITコミット情報取得
process.env.VITE_GUI_COMMIT_HASH = "";
process.env.VITE_GUI_COMMIT_DATE = "";

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react(), tsconfigPaths()],
	assetsInclude: ["**/*.bmp", "**/*.zip"],
	build: {
		rollupOptions: {
			external: /\/frontend\/src\/mocks\/[^/]*$/,
		},
	},
	test: {
		environment: "jsdom",
		globalSetup: "./src/test/test-globals.ts",
		setupFiles: ["./src/test/vitest.setup.ts"],
		deps: {
			optimizer: {
				web: {
					include: ["vitest-canvas-mock"],
				},
			},
		},
	},
	optimizeDeps: {
		exclude: ["node_modules/.vite"],
		force: true,
	},
});
