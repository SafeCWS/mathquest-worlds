'use client'

/* The 3D code is large, and drawing the first pictures keeps a slow tablet busy for a second or more.
   It waits for this: the page's words, buttons and background paint first, then the figures arrive in their placeholders. */
let painted: Promise<void> | null = null
/** Resolves after the page has loaded and painted a frame. */
export function afterPaint(): Promise<void> {
  return (painted ??= new Promise((ok) => {
    const go = () => requestAnimationFrame(() => setTimeout(ok, 0)) // the frame after this one is on screen
    if (document.readyState === 'complete') go()
    else addEventListener('load', go, { once: true })
  }))
}
