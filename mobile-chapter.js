import './mobile-chapter.css'

// Shared mobile layout & orientation helper for all chapter pages
if (typeof window !== 'undefined' && !window.__mmMobileChapterInit) {
  window.__mmMobileChapterInit = true

  const root = document.documentElement

  function syncHudOffsets() {
    const hdr = document.querySelector('section#hud > header') || document.querySelector('header')
    let hdrBottom = 56
    if (hdr && !hdr.closest('[hidden]')) {
      const r = hdr.getBoundingClientRect()
      if (r.height > 4) hdrBottom = Math.ceil(r.bottom)
    }
    root.style.setProperty('--mm-hdr-b', hdrBottom + 'px')

    // Check any visible secondary top bar (#stealthPill, #watchHud, #flightHud, #bossHud, #weatherPill, standalone #squadBar)
    // Reading getBoundingClientRect() after setting --mm-hdr-b flushes layout so secBottom is always accurate in one pass.
    let secBottom = hdrBottom
    const secSels = ['#stealthPill', '#watchHud', '#flightHud', '#bossHud', '#weatherPill', 'section#hud > #squadBar']
    for (const sel of secSels) {
      const el = document.querySelector(sel)
      if (!el || el.hidden || el.closest('[hidden]')) continue
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      const r = el.getBoundingClientRect()
      if (r.height > 2) secBottom = Math.max(secBottom, Math.ceil(r.bottom))
    }
    root.style.setProperty('--mm-sec-b', secBottom + 'px')

    let topClear = secBottom
    for (const sel of ['section#hud > #staminaBar', '#bars']) {
      const el = document.querySelector(sel)
      if (!el || el.hidden || el.closest('[hidden]')) continue
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      const r = el.getBoundingClientRect()
      if (r.height > 1) topClear = Math.max(topClear, Math.ceil(r.bottom))
    }
    root.style.setProperty('--mm-top-clear', topClear + 'px')
  }

  function scheduleSync() {
    syncHudOffsets()
  }

  function install() {
    syncHudOffsets()
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(scheduleSync)
      const hdr = document.querySelector('section#hud > header') || document.querySelector('header')
      if (hdr) ro.observe(hdr)
      for (const sel of ['#stealthPill', '#watchHud', '#flightHud', '#bossHud', '#weatherPill', 'section#hud > #squadBar']) {
        const el = document.querySelector(sel)
        if (el) ro.observe(el)
      }
    }
    const hud = document.getElementById('hud')
    if (hud && typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(scheduleSync)
      mo.observe(hud, { attributes: true, attributeFilter: ['hidden', 'class', 'style'], subtree: true })
    }
    // Suppress accidental long-press context menu on virtual touch pads/buttons
    for (const sel of ['#pad', '#moves', '#use']) {
      const el = document.querySelector(sel)
      if (el) el.addEventListener('contextmenu', (e) => e.preventDefault())
    }
    // Let the pad respond immediately on pointerdown even before finger moves
    const pad = document.getElementById('pad')
    if (pad) {
      pad.addEventListener('pointerdown', (e) => {
        if (typeof pad.onpointermove === 'function') {
          queueMicrotask(() => pad.onpointermove(e))
        }
      })
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true })
  } else {
    install()
  }

  addEventListener('resize', scheduleSync, { passive: true })

  // Dispatch delayed resize events on mobile orientationchange / visualViewport changes
  function onOrientation() {
    scheduleSync()
    setTimeout(() => { dispatchEvent(new Event('resize')); scheduleSync() }, 90)
    setTimeout(() => { dispatchEvent(new Event('resize')); scheduleSync() }, 280)
  }
  addEventListener('orientationchange', onOrientation, { passive: true })
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleSync, { passive: true })
  }
}
