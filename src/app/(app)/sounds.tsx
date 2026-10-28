import * as Haptics from 'expo-haptics'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppState, Pressable, View } from 'react-native'
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

import { Chip, Screen, Text } from '@/components/ui'
import {
  NightSky,
  playSleepSound,
  SLEEP_SOUND_LIST,
  type SleepSound,
  SOUND_EMOJI,
  SOUND_TIMERS,
  stopSleepSound,
  useSleepSound,
} from '@/features/sleep'
import { analytics } from '@/lib/analytics'

const VOLUMES = [0.3, 0.5, 0.7, 1] as const

/** Ticks each second while a timer runs, and stops a sound whose timer ran out in the background */
function useRemaining(endsAt: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!endsAt) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() >= endsAt) stopSleepSound()
    })
    return () => {
      clearInterval(id)
      subscription.remove()
    }
  }, [endsAt])
  return endsAt ? Math.max(0, endsAt - now) : null
}

export default function SoundsScreen() {
  const { t } = useTranslation()
  const playing = useSleepSound((state) => state.playing)
  const timer = useSleepSound((state) => state.timer)
  const volume = useSleepSound((state) => state.volume)
  const endsAt = useSleepSound((state) => state.endsAt)
  const remaining = useRemaining(playing ? endsAt : null)
  const left =
    remaining === null
      ? null
      : `${Math.floor(remaining / 60000)}:${String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0')}`

  const toggle = (sound: SleepSound) => {
    void Haptics.selectionAsync()
    if (playing === sound) {
      stopSleepSound()
      return
    }
    void playSleepSound(sound)
    analytics.track({ name: 'sleep_sound', sound })
  }

  return (
    <Screen scroll contentClassName="gap-5">
      <Text variant="h1">{t('sounds.title')}</Text>

      <NightSky style={{ padding: 20, gap: 6 }}>
        <Text variant="h3" style={{ color: '#FFFFFF' }}>
          {playing ? t(`sounds.names.${playing}`) : t('sounds.pick')}
        </Text>
        <Text variant="caption" style={{ color: 'rgba(255,255,255,0.78)' }}>
          {playing
            ? left
              ? t('sounds.stopsIn', { time: left })
              : t('sounds.noTimer')
            : t('sounds.hint')}
        </Text>
      </NightSky>

      <View className="flex-row flex-wrap gap-3">
        {SLEEP_SOUND_LIST.map((sound, index) => (
          <Animated.View
            key={sound}
            entering={FadeInDown.delay(index * 50)}
            style={{ flexGrow: 1, flexBasis: '45%', minWidth: '45%' }}
          >
            <SoundCard
              sound={sound}
              active={playing === sound}
              label={t(`sounds.names.${sound}`)}
              onPress={() => toggle(sound)}
            />
          </Animated.View>
        ))}
      </View>

      <Row title={t('sounds.timer')}>
        {SOUND_TIMERS.map((minutes) => (
          <Chip
            key={minutes}
            label={minutes ? t('sounds.minutes', { count: minutes }) : t('sounds.forever')}
            selected={timer === minutes}
            onPress={() => useSleepSound.getState().setTimer(minutes)}
          />
        ))}
      </Row>
      <Row title={t('sounds.volume')}>
        {VOLUMES.map((value) => (
          <Chip
            key={value}
            label={`${Math.round(value * 100)}%`}
            selected={volume === value}
            onPress={() => useSleepSound.getState().setVolume(value)}
          />
        ))}
      </Row>
      <Text variant="caption" tone="muted">
        {t('sounds.note')}
      </Text>
    </Screen>
  )
}

function SoundCard({
  sound,
  active,
  label,
  onPress,
}: {
  sound: SleepSound
  active: boolean
  label: string
  onPress: () => void
}) {
  const pulse = useSharedValue(0)
  useEffect(() => {
    pulse.value = active
      ? withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true)
      : withTiming(0)
  }, [active, pulse])
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.12 }] }))

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      onPress={onPress}
      testID={`sound-${sound}`}
      className={
        active
          ? 'items-center gap-2 rounded-3xl bg-primary py-6 active:scale-95'
          : 'items-center gap-2 rounded-3xl border border-border bg-card py-6 active:scale-95'
      }
    >
      <Animated.Text style={[{ fontSize: 40 }, style]}>{SOUND_EMOJI[sound]}</Animated.Text>
      <Text variant="label" tone={active ? 'inverse' : 'default'}>
        {label}
      </Text>
      <Text variant="caption" tone={active ? 'inverse' : 'muted'}>
        {active ? '❚❚' : '▶'}
      </Text>
    </Pressable>
  )
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  )
}
