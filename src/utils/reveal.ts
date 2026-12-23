export function reveal(id: string) {
  requestAnimationFrame(() => {
    const section = document.getElementById(id)
    if (!section) return
    section.focus({ preventScroll: true })
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    section.scrollIntoView?.({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
  })
}
