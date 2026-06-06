import { useEffect } from 'react'

const HIDE_AFTER_MS = 900

function flashInner(el: HTMLElement, timers: Map<HTMLElement, ReturnType<typeof setTimeout>>) {
  el.classList.add('scroll-reveal--active')
  const prev = timers.get(el)
  if (prev) clearTimeout(prev)
  timers.set(
    el,
    setTimeout(() => {
      el.classList.remove('scroll-reveal--active')
      timers.delete(el)
    }, HIDE_AFTER_MS),
  )
}

export function ScrollbarReveal() {
  useEffect(() => {
    const html = document.documentElement
    let htmlTimer: ReturnType<typeof setTimeout> | undefined
    const innerTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
    const innerHandlers = new Map<HTMLElement, () => void>()

    const flashHtml = () => {
      html.classList.add('is-scrolling')
      if (htmlTimer) clearTimeout(htmlTimer)
      htmlTimer = setTimeout(() => {
        html.classList.remove('is-scrolling')
        htmlTimer = undefined
      }, HIDE_AFTER_MS)
    }

    const bindScrollRevealNodes = () => {
      document.querySelectorAll('.scroll-reveal').forEach((node) => {
        if (!(node instanceof HTMLElement) || innerHandlers.has(node)) return
        const onScroll = () => flashInner(node, innerTimers)
        node.addEventListener('scroll', onScroll, { passive: true })
        innerHandlers.set(node, onScroll)
      })
    }

    const onWindowScroll = () => {
      flashHtml()
    }

    const onWheelCapture = (e: WheelEvent) => {
      let el: HTMLElement | null =
        e.target instanceof HTMLElement ? e.target : (e.target as Node).parentElement
      let depth = 0
      while (el && depth < 24) {
        if (el.classList.contains('scroll-reveal')) {
          const canY = el.scrollHeight > el.clientHeight + 1
          const canX = el.scrollWidth > el.clientWidth + 1
          if (canY || canX) {
            flashInner(el, innerTimers)
            return
          }
        }
        el = el.parentElement
        depth++
      }
    }

    bindScrollRevealNodes()
    const mo = new MutationObserver(() => {
      bindScrollRevealNodes()
    })
    mo.observe(document.body, { childList: true, subtree: true })

    window.addEventListener('scroll', onWindowScroll, { passive: true })
    document.addEventListener('wheel', onWheelCapture, { passive: true, capture: true })

    return () => {
      mo.disconnect()
      window.removeEventListener('scroll', onWindowScroll)
      document.removeEventListener('wheel', onWheelCapture, true)
      if (htmlTimer) clearTimeout(htmlTimer)
      html.classList.remove('is-scrolling')
      for (const t of innerTimers.values()) clearTimeout(t)
      innerTimers.clear()
      innerHandlers.forEach((fn, el) => {
        el.removeEventListener('scroll', fn)
      })
      innerHandlers.clear()
      document.querySelectorAll('.scroll-reveal--active').forEach((n) => {
        n.classList.remove('scroll-reveal--active')
      })
    }
  }, [])

  return null
}
