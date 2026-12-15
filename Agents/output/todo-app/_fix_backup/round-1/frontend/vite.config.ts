I'll analyze the project structure and dependencies to write the Vite configuration file.

Looking at the manifest, I need to create `frontend/vite.config.ts` which is the Vite build tool configuration. Based on the SDD, this is a React 18 + Vite + TypeScript project using Tailwind CSS.

Let me check the relevant files to understand the setup:

The Vite config needs to:
1. Use the React plugin for JSX/TSX support
2. Configure the dev server to run on port 5173 (as specified in the SDD)
3. Set up proper TypeScript and React integration

Here's the complete file:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
})
```