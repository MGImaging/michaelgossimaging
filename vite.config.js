import { dirname, resolve, relative, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { conceptGridHtml } from './src/concepts-data.js'

const root = dirname(fileURLToPath(import.meta.url))

// Cloudflare Web Analytics. Replace the placeholder (or set VITE_CF_BEACON_TOKEN) to enable the beacon.
const CF_BEACON_TOKEN = process.env.VITE_CF_BEACON_TOKEN || 'CF_TOKEN_PLACEHOLDER'

const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'

function beaconToken() {
  const token = String(CF_BEACON_TOKEN || '').trim()
  if (!token || token === 'CF_TOKEN_PLACEHOLDER') return ''
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return ''
  return token
}

function beaconSnippet(token) {
  return `<script defer src="${BEACON_SRC}" data-cf-beacon='{"token": "${token}"}'></script>`
}

function injectBeaconIntoHtml(html, token) {
  if (!token || html.includes(BEACON_SRC)) return html
  const tag = `    ${beaconSnippet(token)}\n`
  if (html.includes('</body>')) return html.replace('</body>', `${tag}</body>`)
  return html + tag
}

function syncIgPage() {
  const src = readFileSync(resolve(root, 'index.html'), 'utf8')
  if (!src.includes('name="robots"') || !src.includes('rel="canonical"')) {
    throw new Error('index.html is missing robots or canonical; cannot build /ig/')
  }
  const html = src
    .replace(/<meta name="robots" content="[^"]*" \/>/, '<meta name="robots" content="noindex, follow" />')
    .replace(/<link rel="canonical" href="[^"]*" \/>/, '<link rel="canonical" href="https://michaelgossimaging.com/" />')
    .replace('<body data-page="home">', '<body data-page="home" data-ig="1">')
    .replace(
      '<input type="radio" name="need" value="Website" required>',
      '<input type="radio" name="need" value="Website" required checked>',
    )
  const dir = resolve(root, 'ig')
  mkdirSync(dir, { recursive: true })
  writeFileSync(resolve(dir, 'index.html'), html)
}

function walkHtml(dir, visit) {
  if (!existsSync(dir)) return
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, ent.name)
    if (ent.isDirectory()) walkHtml(path, visit)
    else if (ent.name.endsWith('.html')) visit(path)
  }
}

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

function sitePages() {
  let outDir = resolve(root, 'dist')
  return {
    name: 'site-pages',
    configResolved(config) {
      outDir = config.build.outDir
      if (!outDir.startsWith('/')) outDir = resolve(config.root, outDir)
    },
    buildStart() {
      syncIgPage()
    },
    transformIndexHtml(html) {
      return injectBeaconIntoHtml(html, beaconToken())
    },
    closeBundle() {
      const token = beaconToken()
      if (!token) return
      const dist = outDir
      walkHtml(dist, (file) => {
        const rel = relative(dist, file).split('\\').join('/')
        if (rel === 'samples' || rel.startsWith('samples/')) return
        const before = readFileSync(file, 'utf8')
        const after = injectBeaconIntoHtml(before, token)
        if (after !== before) writeFileSync(file, after)
      })
    },
    handleHotUpdate({ file }) {
      if (file === resolve(root, 'index.html')) syncIgPage()
    },
  }
}

syncIgPage()

export default defineConfig({
  plugins: [tailwindcss(), injectConceptGrid(), sitePages()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        concepts: resolve(root, 'concepts/index.html'),
        portfolio: resolve(root, 'portfolio/index.html'),
        ig: resolve(root, 'ig/index.html'),
        thanks: resolve(root, 'thanks/index.html'),
        inquiry: resolve(root, 'inquiry/index.html'),
        inquiryThanks: resolve(root, 'inquiry/thanks/index.html'),
      },
    },
  },
})
