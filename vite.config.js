import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { conceptGridHtml } from './src/concepts-data.js'

const root = dirname(fileURLToPath(import.meta.url))

function injectConceptGrid() {
  return {
    name: 'inject-concept-grid',
    transformIndexHtml(html) {
      if (!html.includes('id="gallery-grid"')) return html
      const cards = conceptGridHtml()
      return html.replace(
        /<div id="gallery-grid"[^>]*>[\s\S]*?<\/div>/,
        `<div id="gallery-grid" class="gallery-grid">${cards}</div>`,
      )
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), injectConceptGrid()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        concepts: resolve(root, 'concepts/index.html'),
        portfolio: resolve(root, 'portfolio/index.html'),
      },
    },
  },
})
