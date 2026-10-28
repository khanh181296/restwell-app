import { useTranslation } from 'react-i18next'

import { splitMinutes } from './calc'

/** Formats minutes as "7h 30m", or "8h" / "45m" when one part is zero */
export function useDuration() {
  const { t } = useTranslation()
  return (value: number) => {
    const { hours, minutes } = splitMinutes(value)
    if (!hours) return t('sleep.durationMinutes', { minutes })
    if (!minutes) return t('sleep.durationHours', { hours })
    return t('sleep.duration', { hours, minutes })
  }
}
