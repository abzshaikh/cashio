import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import { Panel } from '../common/Panel';
import { RowMenu } from '../common/RowMenu';
import { SkeletonRows } from '../common/LoadingState';
import { CurrencyText } from '../common/CurrencyText';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { formatDate } from '../../utils/formatDate';
import { assetTypeMeta } from '../../config/assetTypes';
import type { Asset } from '../../types/asset';

interface AssetsSectionProps {
  assets: Asset[] | null;
  error: Error | null;
  currency?: string;
  onAdd: () => void;
  onEdit: (asset: Asset) => void;
  onDelete: (asset: Asset) => void;
  onRetry: () => void;
}

/**
 * The "Other Assets" management card on `NetWorthPage` — everything the
 * page tracks manually rather than reading from an `Account` (see
 * `types/asset.ts`). Same "named list with edit/delete icon actions"
 * shape as `BudgetTemplatesSection`, plus an "Add" action since (unlike a
 * template) a manual asset has nothing else to be derived from.
 */
export function AssetsSection({ assets, error, currency, onAdd, onEdit, onDelete, onRetry }: AssetsSectionProps) {
  return (
    <Panel
      title="Other assets"
      description="Property, vehicles and anything else of value. Your accounts are counted already."
      flush
      action={
        <Button variant="outlined" size="small" startIcon={<AddOutlinedIcon />} onClick={onAdd}>
          Add asset
        </Button>
      }
    >
      {error && <ErrorState error={error} onRetry={onRetry} />}
      {!error && assets === null && <SkeletonRows rows={3} />}
      {!error && assets !== null && assets.length === 0 && (
        <EmptyState
          icon={<SavingsOutlinedIcon fontSize="inherit" />}
          title="No other assets yet"
          description="Add anything of value that isn’t an account, so your net worth reflects it."
          actionLabel="Add asset"
          onAction={onAdd}
        />
      )}
      {!error && assets !== null && assets.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {assets.map((asset) => {
            const Icon = assetTypeMeta[asset.type].icon;
            return (
              <Box
                component="li"
                key={asset.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  px: { xs: 2, sm: 3 },
                  py: 1,
                  minHeight: 64,
                  '& + &': { borderTop: 1, borderColor: 'divider' },
                }}
              >
                <Icon fontSize="small" sx={{ color: 'text.secondary' }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontWeight: 500 }}>
                    {asset.label}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {assetTypeMeta[asset.type].label} · as of {formatDate(asset.asOf)}
                  </Typography>
                </Box>
                <Typography component="span" sx={{ fontWeight: 600 }}>
                  <CurrencyText amount={asset.value} currency={currency} />
                </Typography>
                <RowMenu
                  label={`Actions for ${asset.label}`}
                  items={[
                    { label: 'Edit asset', icon: EditOutlinedIcon, onSelect: () => onEdit(asset) },
                    {
                      label: 'Delete asset',
                      icon: DeleteOutlineOutlinedIcon,
                      onSelect: () => onDelete(asset),
                      destructive: true,
                    },
                  ]}
                />
              </Box>
            );
          })}
        </Box>
      )}
    </Panel>
  );
}
