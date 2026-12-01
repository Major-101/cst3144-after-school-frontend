/**
 * Sets an inline SVG placeholder on an <img> element if its asset fails to load.
 *
 * @param {Event} event - The DOM image error event
 * @param {string} topic - Lesson topic displayed inside the fallback graphic
 */
export function handleLessonImageError(event, topic) {
  if (event.target.dataset.fallbackApplied) return;
  event.target.dataset.fallbackApplied = 'true';

  const svgFallback = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180"><rect width="300" height="180" fill="%23f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="sans-serif" font-weight="600" font-size="16">${encodeURIComponent(topic || 'Class Image')}</text></svg>`;
  event.target.src = svgFallback;
}
