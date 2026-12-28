import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  'media-src media:',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

// Só no build: em desenvolvimento, o Vite precisa de scripts inline e WebSocket.
function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  }
}

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        // O índice é uma segunda entrada para as medições e os testes o abrirem sem passar pela tela.
        input: { index: 'src/main/index.ts', 'vault-index': 'src/main/vault-index.ts' },
      },
    },
  },
  // Com sandbox, o preload precisa ser CommonJS e não pode carregar pacotes.
  preload: {
    build: {
      externalizeDeps: false,
      rollupOptions: { output: { format: 'cjs', entryFileNames: '[name].cjs' } },
    },
  },
  renderer: {
    plugins: [react(), tailwindcss(), contentSecurityPolicy()],
    // Arquivos pequenos virariam `data:`, que a CSP bloqueia.
    build: { assetsInlineLimit: 0 },
  },
})
