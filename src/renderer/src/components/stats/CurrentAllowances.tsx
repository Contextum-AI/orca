import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useUsageMachine } from '../status-bar/usage/use-usage-host-options'
import { Button } from '../ui/button'
import { useOwnerUsageRateLimits } from '../status-bar/usage/use-owner-usage-rate-limits'
import { ProviderPanel } from '../status-bar/usage/provider-usage-panel'
import { formatPlanLabel } from '../status-bar/usage/usage-roster-formatting'
import { getProviderDisplayName } from '../../../../shared/agent-usage/display/usage-provider-windows'
import { normalizeUsagePercentageDisplay } from '../../../../shared/agent-usage/display/usage-percentage-display'
import { allowanceRows } from './allowance-rows'

export function CurrentAllowances(): React.JSX.Element {
  const t = useTranslate()
  const local = useAppStoreKey('rateLimits')
  const machine = useUsageMachine()
  const owner = useOwnerUsageRateLimits(local, machine.pickedHostId)
  const settings = useAppStoreKey('settings')
  const display = normalizeUsagePercentageDisplay(useAppStoreKey('usagePercentageDisplay'))
  const refreshLocal = appStoreActions.refreshRateLimits
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const rows = allowanceRows(owner, settings)

  async function refresh(): Promise<void> {
    if (busy || !owner.owner) {
      return
    }
    setBusy(true)
    setFailed(false)
    try {
      const reload = owner.refreshRemote ?? refreshLocal
      await reload(['claude', 'codex'])
    } catch {
      setFailed(true)
    }
    setBusy(false)
  }

  return (
    <section className="mt-4 border-y border-border/60 py-4" aria-busy={busy}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">
          {t('auto.components.settings.CursorAccountsSection.usageTitle', 'Plan usage')}
          {owner.remoteOwner && (
            <span className="text-muted-foreground"> · {owner.remoteOwner.label}</span>
          )}
        </h4>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={refresh}
          disabled={busy || !owner.owner}
          aria-label={t(
            'auto.components.settings.CursorAccountsSection.refreshUsage',
            'Refresh usage'
          )}
        >
          <RefreshCw className={busy ? 'size-3.5 animate-spin' : 'size-3.5'} />
        </Button>
      </div>
      {failed || owner.remoteUnreachable ? (
        <p role="alert" className="text-xs text-destructive">
          {t('auto.components.status.bar.UsageRosterPanel.usageUnavailable', 'Usage unavailable')}
        </p>
      ) : null}
      {rows.length === 0 && !owner.remoteUnreachable && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t('auto.components.status.bar.UsageRosterPanel.noUsageData', 'No usage data')}
        </p>
      )}
      <div className="grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {rows.map(({ key, provider, label, active, limits }) => (
          <article
            key={key}
            className="mt-2 min-w-0 rounded-lg border border-border/60 bg-card p-3"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="min-w-0 break-all text-muted-foreground">
                {label}
                {active && (
                  <span className="ml-1 text-foreground">
                    {t('accounts.directory.active', 'Active')}
                  </span>
                )}
              </span>
              {limits && formatPlanLabel(limits.planType, limits.provider)}
            </div>
            {limits ? (
              <ProviderPanel p={limits} usagePercentageDisplay={display} />
            ) : (
              <div className="text-xs">
                {getProviderDisplayName(provider)} ·{' '}
                {t('auto.components.status.bar.UsageRosterPanel.notChecked', 'No reading yet')}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
