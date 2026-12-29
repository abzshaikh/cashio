import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import { Panel } from '../common/Panel';
import { RowMenu } from '../common/RowMenu';
import { SkeletonRows } from '../common/LoadingState';
import { CurrencyText } from '../common/CurrencyText';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { formatDate } from '../../utils/formatDate';
import { liabilityTypeMeta } from '../../config/liabilityTypes';
import type { Liability } from '../../types/liability';

interface LiabilitiesSectionProps {
  liabilities: Liability[] | null;
  error: Error | null;
  currency?: string;
  onAdd: () => void;
  onEdit: (liability: Liability) => void;
  onDelete: (liability: Liability) => void;
  onRetry: () => void;
}

/** The debt-side mirror of `AssetsSection` — everything owed that isn't
 * already a credit card `Account` or a tracked `Debt` (see
 * `types/liability.ts`). */
export function LiabilitiesSection({
  liabilities,
  error,
  currency,
  onAdd,
  onEdit,
  onDelete,
  onRetry,
}: LiabilitiesSectionProps) {
  return (
    <Panel
      title="Other liabilities"
      description="Money owed that isn’t a credit card or a tracked debt. Those are counted already."
      flush
      action={
        <Button variant="outlined" size="small" startIcon={<AddOutlinedIcon />} onClick={onAdd}>
          Add liability
        </Button>
      }
    >
      {error && <ErrorState error={error} onRetry={onRetry} />}
      {!error && liabilities === null && <SkeletonRows rows={3} />}
      {!error && liabilities !== null && liabilities.length === 0 && (
        <EmptyState
          icon={<RequestQuoteOutlinedIcon fontSize="inherit" />}
          title="No other liabilities yet"
          description="Add tax owed or anything else that isn’t a card or a tracked debt."
          actionLabel="Add liability"
          onAction={onAdd}
        />
      )}
      {!error && liabilities !== null && liabilities.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {liabilities.map((liability) => {
            const Icon = liabilityTypeMeta[liability.type].icon;
            return (
              <Box
                component="li"
                key={liability.id}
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
                    {liability.label}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {liabilityTypeMeta[liability.type].label} · as of {formatDate(liability.asOf)}
                  </Typography>
                </Box>
                <Typography component="span" sx={{ fontWeight: 600 }}>
                  <CurrencyText amount={liability.value} currency={currency} />
                </Typography>
                <RowMenu
                  label={`Actions for ${liability.label}`}
                  items={[
                    { label: 'Edit liability', icon: EditOutlinedIcon, onSelect: () => onEdit(liability) },
                    {
                      label: 'Delete liability',
                      icon: DeleteOutlineOutlinedIcon,
                      onSelect: () => onDelete(liability),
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
