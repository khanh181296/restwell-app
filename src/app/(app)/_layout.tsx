import { Redirect, Tabs } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { BRAND } from '@/brand'
import { FunTabBar } from '@/components/navigation/fun-tab-bar'
import { useAppStore } from '@/features/app'

export default function AppLayout() {
  const { t } = useTranslation()
  const onboarded = useAppStore((state) => state.onboarded)

  if (!onboarded) return <Redirect href="/welcome" />

  return (
    <Tabs
      tabBar={(props) => <FunTabBar {...props} emoji={BRAND.tabEmoji} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.home'), tabBarButtonTestID: 'tab-home' }}
      />
      <Tabs.Screen name="sounds" options={{ title: t('tabs.sounds') }} />
      <Tabs.Screen name="stats" options={{ title: t('tabs.stats') }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
    </Tabs>
  )
}
