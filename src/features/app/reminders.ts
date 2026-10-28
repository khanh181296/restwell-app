import { BRAND } from '@/brand'
import { bedtimeReminderTimes, useSleepStore } from '@/features/sleep'
import { i18n } from '@/lib/i18n'
import { dailyReminders } from '@/lib/reminders'

/** A wind-down nudge 30 minutes before the chosen bedtime and a "time for bed" at bedtime */
export const appReminders = (now = new Date()) => {
  const [windDown, bedtime] = bedtimeReminderTimes(useSleepStore.getState().bedtime)
  return [
    ...dailyReminders(
      [windDown!],
      {
        title: i18n.t('reminders.windDownTitle'),
        body: i18n.t('reminders.windDownBody', { app: BRAND.name }),
        url: '/sounds',
      },
      now,
    ),
    ...dailyReminders(
      [bedtime!],
      {
        title: i18n.t('reminders.title', { app: BRAND.name }),
        body: i18n.t('reminders.body', { app: BRAND.name }),
        url: '/',
      },
      now,
    ),
  ].sort((a, b) => a.date.getTime() - b.date.getTime())
}
