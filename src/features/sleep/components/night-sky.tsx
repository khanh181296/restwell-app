import { useEffect } from 'react'
import { View, type ViewProps } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

/** Positions in % of the card and twinkle offsets, fixed so the sky looks the same every night */
const STARS = [
  [8, 12, 3, 0],
  [22, 30, 2, 700],
  [35, 8, 2.5, 1300],
  [55, 18, 2, 400],
  [70, 6, 3, 1800],
  [86, 22, 2.5, 1000],
  [92, 48, 2, 2200],
  [6, 52, 2.5, 1600],
  [16, 78, 2, 300],
  [80, 80, 3, 900],
  [64, 90, 2, 2000],
  [42, 92, 2.5, 600],
] as const

export const NIGHT = '#232A66'
export const NIGHT_DEEP = '#171B47'

/** A deep blue card with softly twinkling stars; the same at any app theme, since it is the night */
export function NightSky({ children, style, ...props }: ViewProps) {
  return (
    <View
      {...props}
      style={[{ backgroundColor: NIGHT, borderRadius: 28, overflow: 'hidden' }, style]}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '45%',
          backgroundColor: NIGHT_DEEP,
          opacity: 0.55,
        }}
      />
      {STARS.map(([x, y, size, delay]) => (
        <Star key={`${x}-${y}`} x={x} y={y} size={size} delay={delay} />
      ))}
      {children}
    </View>
  )
}

function Star({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const glow = useSharedValue(0.3)
  useEffect(() => {
    glow.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true),
    )
  }, [delay, glow])
  const style = useAnimatedStyle(() => ({ opacity: glow.value }))
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: `${x}%`,
          top: `${y}%`,
          width: size * 2,
          height: size * 2,
          borderRadius: size,
          backgroundColor: '#FFFFFF',
        },
        style,
      ]}
    />
  )
}
