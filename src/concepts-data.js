/**
 * Concept gallery entries.
 *
 * To add a concept:
 *   1. Put the site in public/concepts/<folder>/ (index.html and assets).
 *   2. Save a 1280x800 desktop screenshot as public/concepts/gallery/<folder>.webp.
 *   3. Append one object to CONCEPTS below (name, trade, folder, and alt text).
 *
 * The gallery page renders this list. Do not hardcode a total anywhere else.
 * Image path and href are derived from the folder name.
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

export function conceptCardHtml(concept, index) {
  const name = escapeHtml(concept.name)
  const trade = escapeHtml(concept.trade)
  const folder = escapeHtml(concept.folder)
  const alt = escapeHtml(concept.alt || `${concept.name} concept site`)
  const eager = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'
  return `<a class="concept-card" href="/concepts/${folder}/" data-reveal>
  <span class="concept-thumb">
    <img src="/concepts/gallery/${folder}.webp" width="1280" height="800" alt="${alt}" ${eager}>
  </span>
  <span class="concept-meta">
    <span class="concept-view">View</span>
    <span class="concept-ident">
      <span class="concept-name">${name}</span>
      <span class="concept-trade">${trade}</span>
    </span>
  </span>
</a>`
}

export function conceptGridHtml(concepts = CONCEPTS) {
  return concepts.map(conceptCardHtml).join('\n')
}
