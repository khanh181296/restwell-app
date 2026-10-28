import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'

const INK = '#4A2E22'
const MOON = '#FFE59A'
const SHADE = '#F6CF6B'

/** The Restwell moon: dozes with closed eyes and floating Z's while you sleep, smiles when awake */
export function Moon({ asleep, size = 150 }: { asleep: boolean; size?: number }) {
  const bob = useSharedValue(0)
  useEffect(() => {
    bob.value = withRepeat(
      withTiming(1, { duration: asleep ? 3200 : 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    )
  }, [asleep, bob])
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -6 * bob.value }, { rotate: `${-4 + 8 * bob.value}deg` }],
  }))

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={style}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={44} fill={MOON} />
          <Circle cx={72} cy={30} r={7} fill={SHADE} />
          <Circle cx={28} cy={72} r={5} fill={SHADE} />
          <Circle cx={78} cy={66} r={3.5} fill={SHADE} />
          {asleep ? (
            <>
              <Path
                d="M30 46 Q36 52 42 46"
                stroke={INK}
                strokeWidth={3.2}
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d="M58 46 Q64 52 70 46"
                stroke={INK}
                strokeWidth={3.2}
                fill="none"
                strokeLinecap="round"
              />
              <Circle cx={50} cy={64} r={3.6} fill={INK} />
            </>
          ) : (
            <>
              <Circle cx={36} cy={46} r={5} fill={INK} />
              <Circle cx={64} cy={46} r={5} fill={INK} />
              <Circle cx={37.6} cy={44} r={1.6} fill="#fff" />
              <Circle cx={65.6} cy={44} r={1.6} fill="#fff" />
              <Path
                d="M42 60 Q50 68 58 60"
                stroke={INK}
                strokeWidth={3.2}
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}
          <Circle cx={26} cy={58} r={5} fill="#FFB3A7" />
          <Circle cx={74} cy={58} r={5} fill="#FFB3A7" />
        </Svg>
      </Animated.View>
      {asleep && (
        <>
          <Zzz delay={0} left={size * 0.78} top={size * 0.08} />
          <Zzz delay={900} left={size * 0.9} top={size * -0.06} />
        </>
      )}
    </View>
  )
}

function Zzz({ delay, left, top }: { delay: number; left: number; top: number }) {
  const rise = useSharedValue(0)
  useEffect(() => {
    rise.value = withDelay(
      delay,
      withRepeat(
        withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 2400 })),
        -1,
      ),
    )
  }, [delay, rise])
  const style = useAnimatedStyle(() => ({
    opacity: rise.value < 0.15 ? rise.value / 0.15 : 1 - (rise.value - 0.15) / 0.85,
    transform: [{ translateY: -24 * rise.value }, { translateX: 8 * rise.value }],
  }))
  return (
    <Animated.Text
      style={[
        { position: 'absolute', left, top, color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
        style,
      ]}
    >
      z
    </Animated.Text>
  )
}
