import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project (but not for libraries in node_modules).
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			// Replaced by the host-based check in hooks.server.ts, which also works over plain
			// http without ORIGIN being set (see src/lib/server/csrf.ts).
			csrf: { trustedOrigins: ['*'] }
		})
	],
	define: {
		__VERSION__: JSON.stringify(process.env.npm_package_version)
	},
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
