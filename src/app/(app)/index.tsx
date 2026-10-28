import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'

import { toast } from '@/components/feedback'
import { Confetti } from '@/components/motion'
import { Chip, Screen, SegmentedControl, Text } from '@/components/ui'
import {
  bedtimesFor,
  Moon,
  nightMinutes,
  NightSky,
  QUALITIES,
  type Quality,
  QUALITY_EMOJI,
  type SleepOption,
  stopSleepSound,
  streak,
  useDuration,
  useSleepStore,
  WAKE_TIMES,
  wakeTimesFrom,
} from '@/features/sleep'
import { maybeShowInterstitial } from '@/lib/ads'
import { analytics } from '@/lib/analytics'
import { playEffect } from '@/lib/sound'

const WHITE = '#FFFFFF'
const SOFT = 'rgba(255,255,255,0.78)'

/** Re-renders every `ms` so clocks and the sleeping timer stay current */
function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

type Mode = 'wake' | 'now'

export default function TonightScreen() {
  const { t, i18n } = useTranslation()
  const now = useNow()
  const sleepingSince = useSleepStore((state) => state.sleepingSince)
  const nights = useSleepStore((state) => state.nights)
  const goalHours = useSleepStore((state) => state.goalHours)
  const wakeTime = useSleepStore((state) => state.wakeTime)
  const [rating, setRating] = useState(false)
  const [burst, setBurst] = useState(0)
  const [mode, setMode] = useState<Mode>('wake')
  const days = streak(nights, goalHours, now)
  const last = nights.at(-1)
  const options = useMemo(
    () => (mode === 'wake' ? bedtimesFor(wakeTime) : wakeTimesFrom(now)),
    [mode, wakeTime, now],
  )
  const hours = useDuration()
  const clock = (stamp: number) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(stamp)

  const goToBed = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    playEffect('whoosh')
    useSleepStore.getState().start()
    analytics.track({ name: 'sleep_started' })
  }

  const wakeUp = () => {
    void Haptics.selectionAsync()
    setRating(true)
  }

  const rate = (quality: Quality) => {
    setRating(false)
    stopSleepSound()
    const night = useSleepStore.getState().finish(quality)
    if (!night) {
      toast.info(t('sleep.notSaved'))
      return
    }
    const minutes = nightMinutes(night)
    analytics.track({ name: 'sleep_logged', minutes, quality })
    if (minutes >= goalHours * 60) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      playEffect('win')
      setBurst((value) => value + 1)
    } else playEffect('add')
    toast.success(t('sleep.saved', { duration: hours(minutes) }))
    maybeShowInterstitial()
  }

  return (
    <Screen scroll contentClassName="gap-5">
      <View className="flex-row items-end justify-between">
        <Text variant="h1">{t('sleep.title')}</Text>
        {days > 0 && (
          <Text variant="label" tone="primary">
            🔥 {t('sleep.streak', { count: days })}
          </Text>
        )}
      </View>

      <NightSky style={{ padding: 24, alignItems: 'center', gap: 14 }}>
        {burst > 0 && <Confetti burstKey={String(burst)} emojis={['⭐', '🌙', '✨', '💤']} />}
        <Moon asleep={sleepingSince !== null} />
        {sleepingSince !== null ? (
          <Animated.View entering={FadeIn} style={{ alignItems: 'center', gap: 4 }}>
            <Text variant="label" style={{ color: SOFT }}>
              {t('sleep.since', { time: clock(sleepingSince) })}
            </Text>
            <Text className="font-nunito-black text-4xl" style={{ color: WHITE }}>
              {hours(Math.max(0, (now.getTime() - sleepingSince) / 60000))}
            </Text>
          </Animated.View>
        ) : (
          <View className="items-center gap-1">
            <Text className="font-nunito-black text-4xl" style={{ color: WHITE }}>
              {clock(now.getTime())}
            </Text>
            <Text variant="label" className="text-center" style={{ color: SOFT }}>
              {t('sleep.alarmHint', { time: wakeTimesFrom(now, [5])[0]!.time })}
            </Text>
          </View>
        )}

        {rating ? (
          <Animated.View
            entering={FadeInDown}
            style={{ width: '100%', alignItems: 'center', gap: 12 }}
          >
            <Text variant="h3" style={{ color: WHITE }}>
              {t('sleep.howWasIt')}
            </Text>
            <View className="flex-row gap-3">
              {QUALITIES.map((quality) => (
                <Pressable
                  key={quality}
                  accessibilityRole="button"
                  accessibilityLabel={t(`sleep.quality.${quality}`)}
                  onPress={() => rate(quality)}
                  testID={`quality-${quality}`}
                  className="h-16 w-16 items-center justify-center rounded-2xl active:scale-90"
                  style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}
                >
                  <Text className="text-3xl">{QUALITY_EMOJI[quality]}</Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={sleepingSince !== null ? wakeUp : goToBed}
            testID={sleepingSince !== null ? 'wake-up' : 'go-to-bed'}
            className="h-14 w-full items-center justify-center rounded-2xl active:scale-95"
            style={{ backgroundColor: sleepingSince !== null ? '#FFE59A' : WHITE }}
          >
            <Text variant="h3" style={{ color: '#232A66' }}>
              {sleepingSince !== null ? t('sleep.wakeUp') : t('sleep.goToBed')}
            </Text>
          </Pressable>
        )}
        {sleepingSince !== null && !rating && (
          <Pressable accessibilityRole="button" onPress={() => useSleepStore.getState().cancel()}>
            <Text variant="caption" style={{ color: SOFT }}>
              {t('sleep.cancel')}
            </Text>
          </Pressable>
        )}
      </NightSky>

      {last && sleepingSince === null && (
        <Animated.View entering={FadeInDown}>
          <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <Text className="text-3xl">{QUALITY_EMOJI[last.quality]}</Text>
            <View className="flex-1">
              <Text variant="caption" tone="muted">
                {t('sleep.lastNight')}
              </Text>
              <Text variant="h3">{hours(nightMinutes(last))}</Text>
              <Text variant="caption" tone="muted">
                {clock(last.start)} → {clock(last.end)}
              </Text>
            </View>
            <Text variant="label" tone={nightMinutes(last) >= goalHours * 60 ? 'primary' : 'muted'}>
              {Math.round((nightMinutes(last) / (goalHours * 60)) * 100)}%
            </Text>
          </View>
        </Animated.View>
      )}

      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        <Text variant="h3">{t('sleep.calculator')}</Text>
        <SegmentedControl<Mode>
          options={[
            { value: 'wake', label: t('sleep.modeWake') },
            { value: 'now', label: t('sleep.modeNow') },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'wake' && (
          <View className="flex-row flex-wrap gap-2">
            {WAKE_TIMES.map((time) => (
              <Chip
                key={time}
                label={time}
                selected={wakeTime === time}
                onPress={() => useSleepStore.getState().setWakeTime(time)}
              />
            ))}
          </View>
        )}
        <Text variant="caption" tone="muted">
          {mode === 'wake' ? t('sleep.bedAt') : t('sleep.wakeAt')}
        </Text>
        {options.map((option, index) => (
          <Option
            key={`${mode}-${option.cycles}`}
            option={option}
            best={option.cycles === 5}
            index={index}
            label={t('sleep.cycles', { count: option.cycles, duration: hours(option.minutes) })}
          />
        ))}
        <Text variant="caption" tone="muted">
          {t('sleep.cycleNote')}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/goal')}
        className="flex-row items-center gap-3 rounded-2xl bg-secondary p-4 active:opacity-70"
      >
        <Text className="text-2xl">🎯</Text>
        <Text variant="label" className="flex-1">
          {t('sleep.goalLink', { duration: hours(goalHours * 60) })}
        </Text>
        <Text tone="primary">›</Text>
      </Pressable>
    </Screen>
  )
}

function Option({
  option,
  best,
  index,
  label,
}: {
  option: SleepOption
  best: boolean
  index: number
  label: string
}) {
  const { t } = useTranslation()
  return (
    <Animated.View entering={FadeInDown.delay(index * 60)}>
      <View
        className={
          best
            ? 'flex-row items-center gap-3 rounded-2xl bg-primary p-4'
            : 'flex-row items-center gap-3 rounded-2xl bg-muted p-4'
        }
      >
        <Text variant="h2" tone={best ? 'inverse' : 'default'}>
          {option.time}
        </Text>
        <Text variant="caption" tone={best ? 'inverse' : 'muted'} className="flex-1">
          {label}
        </Text>
        {best && (
          <Text variant="caption" tone="inverse">
            ⭐ {t('sleep.best')}
          </Text>
        )}
      </View>
    </Animated.View>
  )
}
