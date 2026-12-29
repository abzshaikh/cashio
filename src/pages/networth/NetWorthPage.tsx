import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { StatStrip } from '../../components/common/StatCard';
import { PageHeader } from '../../components/common/PageHeader';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { CurrencyText } from '../../components/common/CurrencyText';
import { AssetsSection } from '../../components/networth/AssetsSection';
import { LiabilitiesSection } from '../../components/networth/LiabilitiesSection';
import { AssetFormDialog } from '../../components/networth/AssetFormDialog';
import { LiabilityFormDialog } from '../../components/networth/LiabilityFormDialog';
import { NetWorthBreakdownCard } from '../../components/networth/NetWorthBreakdownCard';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useConfirm } from '../../context/ConfirmDialogContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useDebts } from '../../hooks/useDebts';
import { useDebtPayments } from '../../hooks/useDebtPayments';
import { createAsset, deleteAsset, subscribeToAssets, updateAsset } from '../../services/assetService';
import {
  createLiability,
  deleteLiability,
  subscribeToLiabilities,
  updateLiability,
} from '../../services/liabilityService';
import {
  getAssetBreakdown,
  getLiabilityBreakdown,
  getNetWorthSummary,
} from '../../utils/netWorthCalculations';
import { parseDateOnly } from '../../utils/formatDate';
import { toMajorUnits } from '../../utils/money';
import type { AssetFormValues } from '../../schemas/assetSchemas';
import type { LiabilityFormValues } from '../../schemas/liabilitySchemas';
import type { Asset } from '../../types/asset';
import type { Liability } from '../../types/liability';
import { getActionErrorMessage } from '../../utils/errorMessages';

type NetWorthTab = 'overview' | 'assets' | 'liabilities';

const TABS: { value: NetWorthTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'assets', label: 'Other assets' },
  { value: 'liabilities', label: 'Other liabilities' },
];

type AssetDialogState = { mode: 'create' } | { mode: 'edit'; asset: Asset } | null;
type LiabilityDialogState = { mode: 'create' } | { mode: 'edit'; liability: Liability } | null;

/**
 * Phase 27: a genuinely new, dedicated page — unlike Phase 25/26's
 * additions to the existing Budgets page, net worth spans accounts, debts,
 * and two brand-new collections, and stands on its own the same way
 * Phase 22/23/24's summary/insights pages do. Almost all of its numbers
 * are reuse rather than new math (see `utils/netWorthCalculations.ts`'s
 * doc comment): only the two manual `assets`/`liabilities` collections are
 * new state this phase actually owns and mutates, so — mirroring
 * `BudgetsPage`'s own reasoning for managing budgets directly — those two
 * subscriptions are managed here rather than through a shared hook, while
 * accounts/debts/debt payments are read via the existing read-only hooks.
 */
export function NetWorthPage() {
  const { user, profile } = useAuth();
  const { success, error: notifyError } = useNotification();
  const confirm = useConfirm();

  const { accounts, error: accountsError, reload: reloadAccounts } = useAccounts();
  const { debts, error: debtsError, reload: reloadDebts } = useDebts();
  const { payments, error: paymentsError, reload: reloadPayments } = useDebtPayments();

  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [assetsError, setAssetsError] = useState<Error | null>(null);
  const [assetsReloadKey, setAssetsReloadKey] = useState(0);

  const [liabilities, setLiabilities] = useState<Liability[] | null>(null);
  const [liabilitiesError, setLiabilitiesError] = useState<Error | null>(null);
  const [liabilitiesReloadKey, setLiabilitiesReloadKey] = useState(0);

  const [tab, setTab] = useState<NetWorthTab>('overview');
  const [assetDialog, setAssetDialog] = useState<AssetDialogState>(null);
  const [liabilityDialog, setLiabilityDialog] = useState<LiabilityDialogState>(null);

  useEffect(() => {
    if (!user) return;
    setAssets(null);
    setAssetsError(null);
    return subscribeToAssets(user.uid, setAssets, setAssetsError);
    // assetsReloadKey lets a "Try again" action force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, assetsReloadKey]);

  useEffect(() => {
    if (!user) return;
    setLiabilities(null);
    setLiabilitiesError(null);
    return subscribeToLiabilities(user.uid, setLiabilities, setLiabilitiesError);
    // liabilitiesReloadKey lets a "Try again" action force a fresh subscription.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, liabilitiesReloadKey]);

  const loadError = accountsError ?? debtsError ?? paymentsError;
  const stillLoading = accounts === null || debts === null || payments === null || assets === null || liabilities === null;

  const summary = useMemo(
    () =>
      getNetWorthSummary(accounts ?? [], debts ?? [], payments ?? [], assets ?? [], liabilities ?? []),
    [accounts, debts, payments, assets, liabilities],
  );
  const assetBreakdown = useMemo(
    () => getAssetBreakdown(accounts ?? [], assets ?? []),
    [accounts, assets],
  );
  const liabilityBreakdown = useMemo(
    () => getLiabilityBreakdown(accounts ?? [], debts ?? [], payments ?? [], liabilities ?? []),
    [accounts, debts, payments, liabilities],
  );

  const handleAssetSubmit = async (values: AssetFormValues) => {
    if (!user) return;
    if (assetDialog?.mode === 'edit') {
      await updateAsset(assetDialog.asset.id, values);
      success('Asset updated');
    } else {
      await createAsset(user.uid, values);
      success('Asset added');
    }
    setAssetDialog(null);
  };

  const handleDeleteAsset = async (asset: Asset) => {
    const confirmed = await confirm({
      title: `Delete asset “${asset.label}”?`,
      message: 'It’s removed for good and no longer counts towards your net worth.',
      confirmLabel: 'Delete asset',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteAsset(asset.id);
      success('Asset deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete asset. Check your connection and try again.'));
    }
  };

  const handleLiabilitySubmit = async (values: LiabilityFormValues) => {
    if (!user) return;
    if (liabilityDialog?.mode === 'edit') {
      await updateLiability(liabilityDialog.liability.id, values);
      success('Liability updated');
    } else {
      await createLiability(user.uid, values);
      success('Liability added');
    }
    setLiabilityDialog(null);
  };

  const handleDeleteLiability = async (liability: Liability) => {
    const confirmed = await confirm({
      title: `Delete liability “${liability.label}”?`,
      message: 'It’s removed for good and no longer counts against your net worth.',
      confirmLabel: 'Delete liability',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteLiability(liability.id);
      success('Liability deleted');
    } catch (error) {
      notifyError(getActionErrorMessage(error, 'We couldn’t delete liability. Check your connection and try again.'));
    }
  };

  const assetInitialValues: AssetFormValues | undefined =
    assetDialog?.mode === 'edit'
      ? {
          type: assetDialog.asset.type,
          label: assetDialog.asset.label,
          value: toMajorUnits(assetDialog.asset.value),
          asOf: parseDateOnly(assetDialog.asset.asOf),
        }
      : undefined;

  const liabilityInitialValues: LiabilityFormValues | undefined =
    liabilityDialog?.mode === 'edit'
      ? {
          type: liabilityDialog.liability.type,
          label: liabilityDialog.liability.label,
          value: toMajorUnits(liabilityDialog.liability.value),
          asOf: parseDateOnly(liabilityDialog.liability.asOf),
        }
      : undefined;

  const currency = profile?.currency;

  return (
    <Box>
      <PageHeader title="Net worth" subtitle="What you own minus what you owe, as of today." />

      {loadError && (
        <ErrorState
          error={loadError}
          onRetry={() => {
            reloadAccounts();
            reloadDebts();
            reloadPayments();
          }}
        />
      )}

      {!loadError && stillLoading && <LoadingState message="Loading net worth" shape="dashboard" />}

      {!loadError && !stillLoading && (
        <>
          <StatStrip
            items={[
              { label: 'Net worth', value: <CurrencyText amount={summary.netWorth} currency={currency} /> },
              { label: 'Total assets', value: <CurrencyText amount={summary.totalAssets} currency={currency} /> },
              {
                label: 'Total liabilities',
                value: <CurrencyText amount={summary.totalLiabilities} currency={currency} />,
              },
            ]}
          />

          <Tabs
            value={tab}
            onChange={(_event, next: NetWorthTab) => setTab(next)}
            aria-label="Net worth sections"
            sx={{ mt: 4, mb: 3 }}
          >
            {TABS.map(({ value, label }) => (
              <Tab key={value} value={value} label={label} id={`net-worth-tab-${value}`} aria-controls="net-worth-panel" />
            ))}
          </Tabs>

          <Box role="tabpanel" id="net-worth-panel" aria-labelledby={`net-worth-tab-${tab}`}>
            {tab === 'overview' && (
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <NetWorthBreakdownCard
                    title="What you own"
                    entries={assetBreakdown}
                    currency={currency}
                    emptyMessage="Nothing yet. Accounts with money in them show up here."
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <NetWorthBreakdownCard
                    title="What you owe"
                    entries={liabilityBreakdown}
                    currency={currency}
                    emptyMessage="Nothing owed. Card balances and debts show up here."
                  />
                </Grid>
              </Grid>
            )}
            {tab === 'assets' && (
              <AssetsSection
                assets={assets}
                error={assetsError}
                currency={currency}
                onAdd={() => setAssetDialog({ mode: 'create' })}
                onEdit={(asset) => setAssetDialog({ mode: 'edit', asset })}
                onDelete={handleDeleteAsset}
                onRetry={() => setAssetsReloadKey((k) => k + 1)}
              />
            )}
            {tab === 'liabilities' && (
              <LiabilitiesSection
                liabilities={liabilities}
                error={liabilitiesError}
                currency={currency}
                onAdd={() => setLiabilityDialog({ mode: 'create' })}
                onEdit={(liability) => setLiabilityDialog({ mode: 'edit', liability })}
                onDelete={handleDeleteLiability}
                onRetry={() => setLiabilitiesReloadKey((k) => k + 1)}
              />
            )}
          </Box>
        </>
      )}

      <AssetFormDialog
        open={assetDialog !== null}
        mode={assetDialog?.mode ?? 'create'}
        initialValues={assetInitialValues}
        onClose={() => setAssetDialog(null)}
        onSubmit={handleAssetSubmit}
      />

      <LiabilityFormDialog
        open={liabilityDialog !== null}
        mode={liabilityDialog?.mode ?? 'create'}
        initialValues={liabilityInitialValues}
        onClose={() => setLiabilityDialog(null)}
        onSubmit={handleLiabilitySubmit}
      />
    </Box>
  );
}
