import {
  averageClock,
  bedtimeReminderTimes,
  bedtimesFor,
  lastDays,
  type Night,
  nightMinutes,
  streak,
  toMinutes,
  toTime,
  wakeTimesFrom,
} from './calc'

const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 9, day, hours, minutes).getTime()
const night = (day: number, bed: number, wake: number, quality: Night['quality'] = 3): Night => ({
  id: `${day}`,
  start: at(day - 1, bed),
  end: at(day, wake),
  quality,
})

describe('clock helpers', () => {
  it('converts both ways and wraps around midnight', () => {
    expect(toMinutes('07:30')).toBe(450)
    expect(toTime(450)).toBe('07:30')
    expect(toTime(-30)).toBe('23:30')
    expect(toTime(24 * 60 + 15)).toBe('00:15')
  })

  it('reminds 30 minutes before bedtime and at bedtime', () => {
    expect(bedtimeReminderTimes('22:30')).toEqual(['22:00', '22:30'])
    expect(bedtimeReminderTimes('00:00')).toEqual(['23:30', '00:00'])
  })
})

describe('sleep cycles', () => {
  it('suggests bedtimes that end on a cycle boundary, plus 15 minutes to fall asleep', () => {
    expect(bedtimesFor('07:00').map((option) => option.time)).toEqual(['21:45', '23:15', '00:45'])
    expect(bedtimesFor('07:00')[1]).toMatchObject({ cycles: 5, minutes: 450 })
  })

  it('suggests wake-up times from now', () => {
    const now = new Date(2026, 9, 10, 23, 0)
    expect(wakeTimesFrom(now).map((option) => option.time)).toEqual(['05:15', '06:45', '08:15'])
  })
})

describe('nights', () => {
  it('measures a night and files it under the morning', () => {
    const nights = [night(10, 23, 7)]
    expect(nightMinutes(nights[0]!)).toBe(480)
    const days = lastDays(nights, 3, new Date(2026, 9, 10, 12))
    expect(days.map((day) => day.minutes)).toEqual([0, 0, 480])
  })

  it('counts the goal streak ending today or yesterday', () => {
    const nights = [night(7, 23, 5), night(8, 23, 7), night(9, 22, 7)]
    expect(streak(nights, 8, new Date(2026, 9, 9, 12))).toBe(2)
    expect(streak(nights, 8, new Date(2026, 9, 10, 12))).toBe(2)
    expect(streak(nights, 8, new Date(2026, 9, 11, 12))).toBe(0)
  })

  it('averages bedtimes across midnight', () => {
    expect(averageClock([at(1, 23), at(2, 1)])).toBe('00:00')
    expect(averageClock([at(1, 22), at(2, 23)])).toBe('22:30')
    expect(averageClock([])).toBeNull()
  })
})
