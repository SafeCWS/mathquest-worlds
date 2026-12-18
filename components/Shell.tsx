import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale } from 'next-intl/server'
import { Gate } from './Gate'
import '@/app/v3.css'

/**
 * Around every 3D screen: its styles (all under .mq) and its own words. The words are a separate
 * file, so a name used by both, such as home.progress, keeps its old text on the older pages.
 * This is not the session check: each route still calls requireSession().
 */
export async function Shell({ player, children }: { player?: boolean; children: ReactNode }) {
  const locale = await getLocale()
  const messages = (await import(`@/i18n/messages/v3.${locale}.json`)).default
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="mq mq--screen"><Gate player={player}>{children}</Gate></div>
    </NextIntlClientProvider>
  )
}
