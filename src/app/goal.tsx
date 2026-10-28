import * as Haptics from 'expo-haptics'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'

import { toast } from '@/components/feedback'
import { SubScreen } from '@/components/layout/sub-screen'
import { Chip, Switch, Text } from '@/components/ui'
import { appReminders, useAppStore } from '@/features/app'
import {
  bedtimeReminderTimes,
  BEDTIMES,
  GOAL_HOURS,
  toMinutes,
  toTime,
  useDuration,
  useSleepStore,
} from '@/features/sleep'
import { analytics } from '@/lib/analytics'
import { disableReminders, enableReminders, scheduleReminders } from '@/lib/reminders'
import { playEffect } from '@/lib/sound'

/** Sleep goal, bedtime and the bedtime reminders */
export default function GoalScreen() {
  const { t } = useTranslation()
  const goalHours = useSleepStore((state) => state.goalHours)
  const bedtime = useSleepStore((state) => state.bedtime)
  const enabled = useAppStore((state) => state.remindersEnabled)
  const [windDown] = bedtimeReminderTimes(bedtime)
  const wake = toTime(toMinutes(bedtime) + goalHours * 60 + 15)
  const duration = useDuration()
  const hours = (value: number) => duration(value * 60)

  const changed = (next: { goalHours?: number; bedtime?: string }) => {
    void Haptics.selectionAsync()
    playEffect('tap')
    const store = useSleepStore.getState()
    if (next.goalHours !== undefined) store.setGoal(next.goalHours)
    if (next.bedtime !== undefined) store.setBedtime(next.bedtime)
    analytics.track({
      name: 'sleep_goal_set',
      hours: useSleepStore.getState().goalHours,
      bedtime: useSleepStore.getState().bedtime,
    })
    if (useAppStore.getState().remindersEnabled) void scheduleReminders(appReminders())
  }

  const toggle = async (value: boolean) => {
    if (!value) {
      useAppStore.getState().setRemindersEnabled(false)
      await disableReminders()
      return
    }
    const granted = await enableReminders(appReminders())
    useAppStore.getState().setRemindersEnabled(granted)
    if (!granted) toast.info(t('settings.remindersDenied'))
  }

  return (
    <SubScreen title={t('goal.title')} subtitle={t('goal.subtitle')}>
      <Section title={t('goal.hours')}>
        {GOAL_HOURS.map((value) => (
          <Chip
            key={value}
            label={hours(value)}
            selected={goalHours === value}
            onPress={() => changed({ goalHours: value })}
          />
        ))}
      </Section>
      <Text variant="caption" tone="muted">
        {t('goal.hoursHint')}
      </Text>

      <Section title={t('goal.bedtime')}>
        {BEDTIMES.map((time) => (
          <Chip
            key={time}
            label={time}
            selected={bedtime === time}
            onPress={() => changed({ bedtime: time })}
          />
        ))}
      </Section>

      <View className="gap-1 rounded-2xl bg-secondary p-4">
        <Text variant="label" className="text-secondary-foreground">
          {t('goal.plan', { bedtime, wake })}
        </Text>
      </View>

      <View className="flex-row items-center gap-3 rounded-3xl bg-primary p-5">
        <Text className="text-3xl">⏰</Text>
        <View className="flex-1">
          <Text variant="h3" tone="inverse">
            {t('goal.remind')}
          </Text>
          <Text variant="caption" tone="inverse" className="opacity-90">
            {t('goal.remindHint', { windDown, bedtime })}
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={(value) => void toggle(value)}
          accessibilityLabel={t('goal.remind')}
          testID="reminders-toggle"
        />
      </View>
    </SubScreen>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  )
}
