import { describe, expect, it } from 'vitest'
import { placeBeside } from './place-beside'

const viewport = { width: 800, height: 600 }
const popup = { width: 260, height: 200 }

describe('placeBeside', () => {
  it('uses the preferred side when it fits', () => {
    const anchor = { left: 100, top: 250, bottom: 280 }
    expect(placeBeside(anchor, popup, viewport, 'below')).toEqual({ left: 100, top: 290 })
    expect(placeBeside(anchor, popup, viewport, 'above')).toEqual({ left: 100, top: 40 })
  })

  it('uses the other side when the preferred one does not fit', () => {
    expect(placeBeside({ left: 100, top: 500, bottom: 530 }, popup, viewport, 'below').top).toBe(290)
    expect(placeBeside({ left: 100, top: 20, bottom: 50 }, popup, viewport, 'above').top).toBe(60)
  })

  it('RF-18: never leaves the window', () => {
    expect(placeBeside({ left: 790, top: 100, bottom: 130 }, popup, viewport, 'below').left).toBe(524)
    expect(placeBeside({ left: -50, top: -900, bottom: -800 }, popup, viewport, 'below')).toEqual({ left: 16, top: 16 })
    expect(placeBeside({ left: 100, top: 10, bottom: 590 }, popup, viewport, 'below').top).toBe(384)
  })
})
