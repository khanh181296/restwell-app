import { timerVolume } from './sounds'

describe('timerVolume', () => {
  const endsAt = 1_000_000

  it('keeps full volume without a timer or before the fade-out', () => {
    expect(timerVolume(null, endsAt + 5000, 0.7)).toBe(0.7)
    expect(timerVolume(endsAt, endsAt - 60_000, 0.7)).toBe(0.7)
    expect(timerVolume(endsAt, endsAt - 8000, 0.7)).toBe(0.7)
  })

  it('fades out over the last seconds and stops when time is up', () => {
    expect(timerVolume(endsAt, endsAt - 4000, 0.8)).toBeCloseTo(0.4)
    expect(timerVolume(endsAt, endsAt - 1, 0.8)).toBeGreaterThan(0)
    expect(timerVolume(endsAt, endsAt, 0.8)).toBeNull()
    expect(timerVolume(endsAt, endsAt + 3_600_000, 0.8)).toBeNull()
  })
})
