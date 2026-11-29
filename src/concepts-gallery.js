import './main.js'
import { CONCEPTS, conceptGridHtml } from './concepts-data.js'

const grid = document.getElementById('gallery-grid')
if (grid && grid.childElementCount === 0) {
  grid.innerHTML = conceptGridHtml(CONCEPTS)
}
