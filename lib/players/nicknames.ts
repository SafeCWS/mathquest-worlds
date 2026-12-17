// The only names a player can have. Made up (colour + thing), never typed, so no real name can get in.
export const NICKNAMES = {
  comet: { en: 'Blue Comet', es: 'Cometa Azul' },
  kite: { en: 'Red Kite', es: 'Papalote Rojo' },
  clover: { en: 'Green Clover', es: 'Trébol Verde' },
  moon: { en: 'Purple Moon', es: 'Luna Morada' },
  boat: { en: 'Orange Boat', es: 'Barco Naranja' },
  shell: { en: 'Pink Shell', es: 'Concha Rosada' },
} as const

export type Nickname = keyof typeof NICKNAMES
export const NICKNAME_KEYS = Object.keys(NICKNAMES) as Nickname[]

export const isNickname = (v: unknown): v is Nickname =>
  typeof v === 'string' && (NICKNAME_KEYS as string[]).includes(v)

export const nicknameText = (nick: Nickname, locale: string): string => NICKNAMES[nick][locale === 'es' ? 'es' : 'en']
