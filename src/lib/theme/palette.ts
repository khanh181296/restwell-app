export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'muted',
  'muted-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'warning',
  'border',
  'input',
  'ring',
  'overlay',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]
export type ColorSchemeName = 'light' | 'dark'

/** RGB channels, mirrored as CSS variables in src/global.css */
export const palette: Record<ColorSchemeName, Record<ColorToken, string>> = {
  light: {
    background: '243 244 252',
    foreground: '24 27 57',
    card: '255 255 255',
    'card-foreground': '24 27 57',
    muted: '227 229 247',
    'muted-foreground': '92 96 132',
    primary: '79 91 213',
    'primary-foreground': '255 255 255',
    secondary: '216 219 248',
    'secondary-foreground': '34 42 119',
    destructive: '226 72 72',
    'destructive-foreground': '255 255 255',
    success: '48 168 112',
    warning: '236 156 40',
    border: '214 217 240',
    input: '198 201 231',
    ring: '79 91 213',
    overlay: '24 27 57',
  },
  dark: {
    background: '15 16 31',
    foreground: '237 238 247',
    card: '25 27 46',
    'card-foreground': '237 238 247',
    muted: '34 36 57',
    'muted-foreground': '163 166 194',
    primary: '105 116 219',
    'primary-foreground': '12 16 49',
    secondary: '39 42 73',
    'secondary-foreground': '194 199 244',
    destructive: '255 110 110',
    'destructive-foreground': '45 10 10',
    success: '88 204 146',
    warning: '250 186 80',
    border: '44 46 68',
    input: '55 58 83',
    ring: '105 116 219',
    overlay: '0 0 0',
  },
}

export function toRgb(channels: string, alpha = 1) {
  const [r, g, b] = channels.split(' ')
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function getColors(scheme: ColorSchemeName) {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [token, toRgb(palette[scheme][token])]),
  ) as Record<ColorToken, string>
}
