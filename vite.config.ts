import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
	server: {
		allowedHosts: ['cyberspace.vub4k4.xyz', 'vub4k4.xyz'],
	},
	plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
})
