import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Meter } from '../common/Meter';
import { RecordHead } from '../common/RecordHead';
import { RowMenu, type RowMenuItem } from '../common/RowMenu';
import { StatusLabel } from '../common/StatusLabel';
import { BUDGET_STATUS_LABELS } from '../../config/budgetStatusLabels';
import { CurrencyText } from '../common/CurrencyText';
import { budgetPeriodMeta } from '../../config/budgetPeriods';
import {
  getBudgetProgress,
  getCategoryActualSpent,
  getBudgetPeriodTransactions,
} from '../../utils/budgetCalculations';
import { getCategoryLabel } from '../../utils/expenseCategoryLookup';
import { formatDate } from '../../utils/formatDate';
import { formatPercent } from '../../utils/formatCurrency';
import type { Budget } from '../../types/budget';
import type { ExpenseCategoryRecord } from '../../types/category';
import type { Transaction } from '../../types/transaction';

interface BudgetCardProps {
  budget: Budget;
  categories: ExpenseCategoryRecord[];
  transactions: Transaction[];
  currency?: string;
  onEdit: (budget: Budget) => void;
  onDelete: (budget: Budget) => void;
  /** Phase 25: optional so existing callers/tests are unaffected — when
   * omitted, the "Save as template" menu item isn't shown. */
  onSaveAsTemplate?: (budget: Budget) => void;
}

/** One budget as a list row: how much is left, then where it went. */
export function BudgetCard({
  budget,
  categories,
  transactions,
  currency,
  onEdit,
  onDelete,
  onSaveAsTemplate,
}: BudgetCardProps) {
  const { total, actual, percentSpent, status } = getBudgetProgress(budget, transactions);
  const periodTransactions = getBudgetPeriodTransactions(budget, transactions);
  const remaining = total - actual;

  const menuItems: RowMenuItem[] = [
    { label: 'Edit budget', icon: EditOutlinedIcon, onSelect: () => onEdit(budget) },
    ...(onSaveAsTemplate
      ? [{ label: 'Save as template', icon: ContentCopyOutlinedIcon, onSelect: () => onSaveAsTemplate(budget) }]
      : []),
    {
      label: 'Delete budget',
      icon: DeleteOutlineOutlinedIcon,
      onSelect: () => onDelete(budget),
      destructive: true,
    },
  ];

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
      <RecordHead
        name={budget.name}
        onOpen={() => onEdit(budget)}
        detail={
          <>
            {budgetPeriodMeta[budget.period].label} · {budget.scope === 'overall' ? 'Overall' : 'By category'} ·{' '}
            <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
              {formatDate(budget.startDate, 'd MMM')} – {formatDate(budget.endDate)}
            </Box>
          </>
        }
        value={
          <>
            <CurrencyText amount={Math.abs(remaining)} currency={currency} /> {remaining < 0 ? 'over' : 'left'}
          </>
        }
        valueDetail={
          <>
            <CurrencyText amount={actual} currency={currency} /> of <CurrencyText amount={total} currency={currency} />
          </>
        }
        menu={<RowMenu label={`Actions for ${budget.name}`} items={menuItems} />}
      />

      <Box sx={{ mt: 1.5, pr: { xs: 0, sm: 7 } }}>
        <Meter value={percentSpent} color={`status.${status}`} label={`${budget.name} spent`} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 0.5, mt: 1 }}>
          <StatusLabel color={`status.${status}`}>{BUDGET_STATUS_LABELS[status]}</StatusLabel>
          <Typography variant="body2" color="textSecondary">
            {formatPercent(percentSpent)} used
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Warn at {budget.warningThreshold}% · Over at {budget.overThreshold}%
          </Typography>
        </Box>

        {budget.scope === 'category' && budget.items.length > 0 && (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1.5, p: 0, maxWidth: 480 }}>
            {budget.items.map((item) => {
              const itemActual = getCategoryActualSpent(periodTransactions, item.categoryId);
              return (
                <Box
                  component="li"
                  key={item.categoryId}
                  sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.5 }}
                >
                  <Typography variant="body2">{getCategoryLabel(categories, item.categoryId)}</Typography>
                  <Typography variant="body2" color={itemActual > item.amount ? 'error' : 'textSecondary'}>
                    <CurrencyText amount={itemActual} currency={currency} /> of{' '}
                    <CurrencyText amount={item.amount} currency={currency} />
                  </Typography>
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
    </Box>
  );
}
