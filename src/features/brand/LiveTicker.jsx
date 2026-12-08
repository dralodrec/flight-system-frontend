import { useEffect, useState } from 'react'

export default function LiveTicker({ weather = false, load, interval }) {
  const [paused, setPaused] = useState(false)
  const [feed, setFeed] = useState({ status: 'loading', items: [], updatedAt: null })
  useEffect(() => {
    let disposed = false, running = false, timer, controller
    async function refresh() {
      if (disposed || running) return
      clearTimeout(timer)
      if (document.visibilityState === 'hidden') { timer = setTimeout(refresh, interval); return }
      running = true
      controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15000)
      try {
        const items = await load(controller.signal)
        if (controller.signal.aborted) throw new Error('Feed timeout')
        if (!disposed) setFeed({ status: 'ready', items, updatedAt: new Date().toISOString() })
      } catch {
        if (!disposed) setFeed(previous => ({ ...previous, status: previous.updatedAt ? 'stale' : 'error' }))
      } finally {
        clearTimeout(timeout)
        running = false
        if (!disposed) timer = setTimeout(refresh, interval)
      }
    }
    const resume = () => { if (document.visibilityState === 'visible') refresh() }
    refresh()
    document.addEventListener('visibilitychange', resume)
    return () => { disposed = true; clearTimeout(timer); controller?.abort(); document.removeEventListener('visibilitychange', resume) }
  }, [load, interval])
  const label = weather ? '24h weather' : 'Flight updates'
  const updated = feed.updatedAt ? `${feed.updatedAt.slice(0, 19).replace('T', ' ')} UTC` : ''
  const text = feed.items.length ? feed.items.join('   •   ') : feed.status === 'error' ? `${weather ? 'Weather' : 'Flight updates'} unavailable. Retrying automatically.` : `Loading ${weather ? '24-hour forecasts' : 'project flight updates'}…`
  return <section className={`brand-ticker ${weather ? 'weather' : 'aviation'}`} aria-label={label}>
    <div className="ticker-source"><strong>{label}</strong><small>{weather ? <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo · forecast</a> : 'Project API · demo records'}</small><small>{feed.status === 'stale' ? 'STALE · ' : ''}{updated ? `Updated ${updated}` : feed.status === 'error' ? 'Unavailable' : 'Connecting…'}</small></div>
    <div className="ticker-window"><p className={paused ? 'paused' : ''} style={{ animationDuration: `${Math.max(45, text.length / 10)}s` }}>{text}</p></div>
    <button aria-label={`${paused ? 'Resume' : 'Pause'} ${label.toLowerCase()}`} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? '▶' : 'Ⅱ'}</button>
  </section>
}
