/**
 * Concept gallery entries.
 *
 * To add a concept:
 *   1. Put the site in public/concepts/<folder>/ (index.html and assets).
 *   2. Save a 1280x800 desktop screenshot as public/concepts/gallery/<folder>.webp
 *      (the static poster and reduced-motion fallback).
 *   3. Add a short muted scroll-through preview as public/concepts/gallery/<folder>.mp4.
 *      A compressed 16:10 clip of the page scrolling is enough; keep it small.
 *      If you omit the clip, the tile uses the poster only.
 *   4. Append one object to CONCEPTS below (name, trade, folder, and alt text).
 *
 * The gallery page renders this list. Do not hardcode a total anywhere else.
 * Poster, preview, and href paths are derived from the folder name unless
 * you set `preview` to a custom URL, or to false to skip a clip.
 */
export const CONCEPTS = [
  {
    name: 'Kindling Air',
    trade: 'Heating and cooling',
    folder: 'kindling-air-4c8e21',
    alt: 'Desktop screenshot of the Kindling Air concept site',
  },
  {
    name: 'Thistle & Ridge',
    trade: 'Roofing',
    folder: 'thistle-ridge-9b3d70',
    alt: 'Desktop screenshot of the Thistle & Ridge concept site',
  },
  {
    name: 'Paper & Pour',
    trade: 'Coffee',
    folder: 'paper-pour-a17f56',
    alt: 'Desktop screenshot of the Paper & Pour concept site',
  },
  {
    name: 'Linen Chair',
    trade: 'Hair studio',
    folder: 'linen-chair-e04c8a',
    alt: 'Desktop screenshot of the Linen Chair concept site',
  },
  {
    name: 'Birchroom Dental',
    trade: 'Dental office',
    folder: 'birchroom-dental-2d6b91',
    alt: 'Desktop screenshot of the Birchroom Dental concept site',
  },
  {
    name: 'Underbough',
    trade: 'Landscaping',
    folder: 'underbough-7f5a33',
    alt: 'Desktop screenshot of the Underbough concept site',
  },
]

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function conceptPreviewUrl(concept) {
  if (concept.preview === false) return null
  if (typeof concept.preview === 'string' && concept.preview) return concept.preview
  return `/concepts/gallery/${concept.folder}.mp4`
}

export function conceptCardHtml(concept, index) {
  const name = escapeHtml(concept.name)
  const trade = escapeHtml(concept.trade)
  const folder = escapeHtml(concept.folder)
  const alt = escapeHtml(concept.alt || `${concept.name} concept site`)
  const eager = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'
  const poster = `/concepts/gallery/${folder}.webp`
  const preview = conceptPreviewUrl(concept)
  const video = preview
    ? `<video class="concept-preview" muted playsinline loop preload="none" poster="${escapeHtml(poster)}" data-src="${escapeHtml(preview)}" aria-hidden="true"></video>`
    : ''
  return `<a class="concept-card" href="/concepts/${folder}/" data-reveal>
  <span class="concept-thumb">
    <img class="concept-poster" src="${escapeHtml(poster)}" width="1280" height="800" alt="${alt}" ${eager}>
    ${video}
  </span>
  <span class="concept-meta">
    <span class="concept-view">View</span>
    <span class="concept-ident">
      <span class="concept-line"><span class="concept-name">${name}</span></span>
      <span class="concept-line"><span class="concept-trade">${trade}</span></span>
    </span>
  </span>
</a>`
}

export function conceptGridHtml(concepts = CONCEPTS) {
  return concepts.map(conceptCardHtml).join('\n')
}
