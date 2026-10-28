import { localDateKey } from '@/lib/utils'

/** One sleep cycle lasts about 90 minutes; waking between cycles feels easier */
export const CYCLE_MINUTES = 90
/** Most people take around 15 minutes to fall asleep */
export const FALL_ASLEEP_MINUTES = 15
const DAY = 24 * 60

export const DEFAULT_GOAL_HOURS = 8
export const GOAL_HOURS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const
export const WAKE_TIMES = [
  '05:00',
  '05:30',
  '06:00',
  '06:30',
  '07:00',
  '07:30',
  '08:00',
  '08:30',
  '09:00',
] as const
export const BEDTIMES = ['21:00', '21:30', '22:00', '22:30', '23:00', '23:30', '00:00'] as const
export const DEFAULT_BEDTIME = '22:30'
/** Nights shorter than this are treated as a mis-tap, not sleep */
export const MIN_NIGHT_MINUTES = 10
/** Longer than this and the user most likely forgot to tap "I'm awake" */
export const MAX_NIGHT_MINUTES = 16 * 60

export type Quality = 1 | 2 | 3 | 4
export const QUALITIES: readonly Quality[] = [1, 2, 3, 4]
export const QUALITY_EMOJI: Record<Quality, string> = { 1: '😫', 2: '😐', 3: '🙂', 4: '😄' }

export type Night = { id: string; start: number; end: number; quality: Quality }

/** "HH:MM" to minutes after midnight */
export function toMinutes(time: string) {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/** Minutes after midnight (any number, wraps around the day) to "HH:MM" */
export function toTime(minutes: number) {
  const value = ((Math.round(minutes) % DAY) + DAY) % DAY
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

export type SleepOption = { time: string; cycles: number; minutes: number }

/** When to go to bed to wake up at `wake` between cycles, most sleep first */
export function bedtimesFor(wake: string, cycles: readonly number[] = [6, 5, 4]): SleepOption[] {
  return cycles.map((count) => ({
    time: toTime(toMinutes(wake) - count * CYCLE_MINUTES - FALL_ASLEEP_MINUTES),
    cycles: count,
    minutes: count * CYCLE_MINUTES,
  }))
}

/** When to set the alarm if going to bed at `now`, most sleep last */
export function wakeTimesFrom(now: Date, cycles: readonly number[] = [4, 5, 6]): SleepOption[] {
  const start = now.getHours() * 60 + now.getMinutes() + FALL_ASLEEP_MINUTES
  return cycles.map((count) => ({
    time: toTime(start + count * CYCLE_MINUTES),
    cycles: count,
    minutes: count * CYCLE_MINUTES,
  }))
}

export const nightMinutes = (night: Night) => Math.round((night.end - night.start) / 60000)

/** A night belongs to the day you wake up on */
export const nightDay = (night: Night) => localDateKey(new Date(night.end))

/** Total sleep per wake-up day */
export function minutesByDay(nights: readonly Night[]) {
  const totals: Record<string, number> = {}
  for (const night of nights)
    totals[nightDay(night)] = (totals[nightDay(night)] ?? 0) + nightMinutes(night)
  return totals
}

/** The last `days` days, oldest first, with the sleep that ended on each */
export function lastDays(nights: readonly Night[], days = 7, now = new Date()) {
  const totals = minutesByDay(nights)
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now)
    date.setDate(now.getDate() - (days - 1 - index))
    const key = localDateKey(date)
    return { key, date, minutes: totals[key] ?? 0 }
  })
}

/** Mornings in a row, ending today or yesterday, after reaching the sleep goal */
export function streak(nights: readonly Night[], goalHours: number, now = new Date()) {
  const totals = minutesByDay(nights)
  const goal = goalHours * 60
  const day = new Date(now)
  let count = 0
  if ((totals[localDateKey(day)] ?? 0) < goal) day.setDate(day.getDate() - 1)
  while ((totals[localDateKey(day)] ?? 0) >= goal) {
    count++
    day.setDate(day.getDate() - 1)
  }
  return count
}

/**
 * Average time of day for `stamps`. Times before noon count as after midnight, so 23:00 and
 * 01:00 average to 00:00 rather than 12:00.
 */
export function averageClock(stamps: readonly number[]) {
  if (!stamps.length) return null
  const minutes = stamps.map((stamp) => {
    const date = new Date(stamp)
    const value = date.getHours() * 60 + date.getMinutes()
    return value < 12 * 60 ? value + DAY : value
  })
  return toTime(minutes.reduce((sum, value) => sum + value, 0) / minutes.length)
}

/** "7h 30m" style split of a duration */
export const splitMinutes = (minutes: number) => ({
  hours: Math.floor(minutes / 60),
  minutes: Math.round(minutes % 60),
})

/** Reminders before bed: a wind-down nudge 30 minutes early and one at bedtime */
export function bedtimeReminderTimes(bedtime: string) {
  return [toTime(toMinutes(bedtime) - 30), bedtime]
}
