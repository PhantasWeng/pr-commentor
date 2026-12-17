import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { UI_LANGUAGE_OPTIONS } from '../i18n/settings'
import { UILanguage } from '../types/settings'
import { useApp } from './context'

export function AboutPage() {
  const { t, settings, update } = useApp()
  return (
    <main className="overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
        <div>
          <img src="/icons/icon128.png" alt="" className="mb-3 size-14" />
          <h1 className="text-2xl font-semibold tracking-tight">PR Commentor</h1>
          <p className="text-sm text-muted-foreground">{t('about-version', { version: chrome.runtime.getManifest().version })}</p>
        </div>
        <div className="flex items-center justify-between gap-4 border-t pt-6">
          <Label htmlFor="ui-language">{t('ui-language-label')}</Label>
          <Select value={settings.uiLanguage} onValueChange={(value) => update((s) => ({ ...s, uiLanguage: value as UILanguage }))}>
            <SelectTrigger id="ui-language" className="min-w-40"><SelectValue /></SelectTrigger>
            <SelectContent align="end">
              {UI_LANGUAGE_OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col items-start gap-3 border-t pt-6 text-sm *:underline *:underline-offset-3">
          <a href="https://github.com/PhantasWeng/pr-commentor" target="_blank" rel="noopener">{t('about-source')}</a>
          <a href="https://chromewebstore.google.com/detail/pr-commentor/oeeinalbokfbkelchgmkpabjohggnppl" target="_blank" rel="noopener">{t('about-store')}</a>
        </div>
      </div>
    </main>
  )
}
