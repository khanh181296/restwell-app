import * as Haptics from 'expo-haptics'
import { X } from 'lucide-react-native'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'

import { Icon, Screen, SegmentedControl, Text } from '@/components/ui'
import {
  averageClock,
  lastDays,
  nightDay,
  nightMinutes,
  QUALITY_EMOJI,
  streak,
  useDuration,
  useSleepStore,
} from '@/features/sleep'
import { playEffect } from '@/lib/sound'

type Range = '7' | '30'

export default function StatsScreen() {
  const { t, i18n } = useTranslation()
  const nights = useSleepStore((state) => state.nights)
  const goalHours = useSleepStore((state) => state.goalHours)
  const [range, setRange] = useState<Range>('7')
  const days = useMemo(() => lastDays(nights, Number(range)), [nights, range])
  const keys = new Set(days.map((day) => day.key))
  const inRange = nights.filter((night) => keys.has(nightDay(night)))
  const tracked = days.filter((day) => day.minutes > 0)
  const average = tracked.length
    ? tracked.reduce((sum, day) => sum + day.minutes, 0) / tracked.length
    : 0
  const goal = goalHours * 60
  const met = days.filter((day) => day.minutes >= goal).length
  const top = Math.max(goal * 1.25, ...days.map((day) => day.minutes))
  const hours = useDuration()
  const clock = (stamp: number) =>
    new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(stamp)
  const recent = [...nights].reverse().slice(0, 14)

  const remove = (id: string) => {
    void Haptics.selectionAsync()
    playEffect('tap')
    useSleepStore.getState().remove(id)
  }

  return (
    <Screen scroll contentClassName="gap-4">
      <Text variant="h1">{t('stats.title')}</Text>
      <SegmentedControl<Range>
        options={[
          { value: '7', label: t('stats.days', { count: 7 }) },
          { value: '30', label: t('stats.days', { count: 30 }) },
        ]}
        value={range}
        onChange={setRange}
      />

      <View className="flex-row flex-wrap gap-3">
        <Tile emoji="😴" label={t('stats.average')} value={average ? hours(average) : '–'} />
        <Tile emoji="🎯" label={t('stats.met')} value={`${met}/${range}`} />
        <Tile
          emoji="🌙"
          label={t('stats.bedtime')}
          value={averageClock(inRange.map((night) => night.start)) ?? '–'}
        />
        <Tile
          emoji="☀️"
          label={t('stats.wake')}
          value={averageClock(inRange.map((night) => night.end)) ?? '–'}
        />
        <Tile emoji="🔥" label={t('stats.streak')} value={String(streak(nights, goalHours))} />
        <Tile
          emoji={
            inRange.length
              ? QUALITY_EMOJI[
                  Math.round(
                    inRange.reduce((sum, night) => sum + night.quality, 0) / inRange.length,
                  ) as 1 | 2 | 3 | 4
                ]
              : '🙂'
          }
          label={t('stats.quality')}
          value={String(inRange.length)}
        />
      </View>

      <View className="gap-3 rounded-3xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Text variant="h3">{t('stats.chart')}</Text>
          <Text variant="caption" tone="muted">
            {t('stats.goalLine', { duration: hours(goal) })}
          </Text>
        </View>
        <View className="h-40 flex-row items-end gap-1">
          {days.map((day) => (
            <View key={day.key} className="flex-1 items-center gap-1">
              <View className="h-32 w-full justify-end overflow-hidden rounded-md bg-muted">
                <View
                  pointerEvents="none"
                  className="absolute left-0 right-0 border-t border-dashed border-primary"
                  style={{ bottom: `${(goal / top) * 100}%` }}
                />
                <View
                  className={day.minutes >= goal ? 'bg-primary' : 'bg-primary/45'}
                  style={{ height: `${Math.min(100, (day.minutes / top) * 100)}%` }}
                />
              </View>
              {range === '7' && (
                <Text variant="caption" tone="muted">
                  {new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' }).format(day.date)}
                </Text>
              )}
            </View>
          ))}
        </View>
      </View>

      <View className="gap-2 rounded-3xl border border-border bg-card p-4">
        <Text variant="h3">{t('stats.nights')}</Text>
        {recent.length ? (
          recent.map((night, index) => (
            <Animated.View key={night.id} entering={FadeInDown.delay(Math.min(index, 6) * 40)}>
              <View
                className={
                  index === recent.length - 1
                    ? 'flex-row items-center gap-3 py-2'
                    : 'flex-row items-center gap-3 border-b border-border py-2'
                }
              >
                <Text className="text-xl">{QUALITY_EMOJI[night.quality]}</Text>
                <View className="flex-1">
                  <Text variant="label">{hours(nightMinutes(night))}</Text>
                  <Text variant="caption" tone="muted">
                    {new Intl.DateTimeFormat(i18n.language, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    }).format(night.end)}
                    {' · '}
                    {clock(night.start)} → {clock(night.end)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('stats.remove')}
                  hitSlop={10}
                  onPress={() => remove(night.id)}
                >
                  <Icon as={X} size={18} color="muted-foreground" />
                </Pressable>
              </View>
            </Animated.View>
          ))
        ) : (
          <Text tone="muted">{t('stats.empty')}</Text>
        )}
      </View>
    </Screen>
  )
}

function Tile({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <View className="min-w-[45%] flex-1 gap-1 rounded-2xl border border-border bg-card p-4">
      <Text className="text-2xl">{emoji}</Text>
      <Text className="font-nunito-black text-xl">{value}</Text>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  )
}
