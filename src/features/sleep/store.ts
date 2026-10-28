import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage'

import {
  DEFAULT_BEDTIME,
  DEFAULT_GOAL_HOURS,
  MAX_NIGHT_MINUTES,
  MIN_NIGHT_MINUTES,
  type Night,
  type Quality,
  WAKE_TIMES,
} from './calc'

type SleepState = {
  goalHours: number
  bedtime: string
  wakeTime: string
  nights: Night[]
  /** When the current night started, while the user is asleep */
  sleepingSince: number | null
  setGoal: (hours: number) => void
  setBedtime: (time: string) => void
  setWakeTime: (time: string) => void
  start: (now?: Date) => void
  /** Ends the current night; returns it, or null when it was too short or too long to count */
  finish: (quality: Quality, now?: Date) => Night | null
  cancel: () => void
  remove: (id: string) => void
}

export const useSleepStore = create<SleepState>()(
  persist(
    (set, get) => ({
      goalHours: DEFAULT_GOAL_HOURS,
      bedtime: DEFAULT_BEDTIME,
      wakeTime: WAKE_TIMES[4],
      nights: [],
      sleepingSince: null,
      setGoal: (goalHours) => set({ goalHours }),
      setBedtime: (bedtime) => set({ bedtime }),
      setWakeTime: (wakeTime) => set({ wakeTime }),
      start: (now = new Date()) => set({ sleepingSince: now.getTime() }),
      finish: (quality, now = new Date()) => {
        const start = get().sleepingSince
        set({ sleepingSince: null })
        if (start === null) return null
        const minutes = (now.getTime() - start) / 60000
        if (minutes < MIN_NIGHT_MINUTES || minutes > MAX_NIGHT_MINUTES) return null
        const night: Night = { id: `${start}`, start, end: now.getTime(), quality }
        set({ nights: [...get().nights, night].sort((a, b) => a.start - b.start) })
        return night
      },
      cancel: () => set({ sleepingSince: null }),
      remove: (id) => set({ nights: get().nights.filter((night) => night.id !== id) }),
    }),
    { name: 'sleep', storage: createJSONStorage(() => zustandStorage) },
  ),
)
