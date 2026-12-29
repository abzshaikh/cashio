import { useId, useState } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { EntryHistory } from '../common/EntryHistory';
import { Meter } from '../common/Meter';
import { RecordHead } from '../common/RecordHead';
import { RowMenu } from '../common/RowMenu';
import { StatusLabel } from '../common/StatusLabel';
import { CurrencyText } from '../common/CurrencyText';
import { debtCategoryMeta } from '../../config/debtCategories';
import { getDebtProgress, type DebtStatus } from '../../utils/debtCalculations';
import { formatDate } from '../../utils/formatDate';
import { formatPercent } from '../../utils/formatCurrency';
import type { Debt } from '../../types/debt';
import type { DebtPayment } from '../../types/debtPayment';

interface DebtCardProps {
  debt: Debt;
  payments: DebtPayment[];
  currency?: string;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onAddPayment: (debt: Debt) => void;
  onDeletePayment: (payment: DebtPayment) => void;
}

const STATUS_LABELS: Record<DebtStatus, string> = {
  safe: 'On track',
  warning: 'Payment approaching',
  nearLimit: 'Payment due soon',
};

/** A short, human line about the next payment — deliberately separate from
 * the status chip's short label, since this one carries the actual day
 * count and due date. */
function dueText(isPaidOff: boolean, daysUntilDue: number, nextPaymentDueDate: string): string | null {
  if (isPaidOff) return null;
  if (daysUntilDue === 0) return `Payment due today (${formatDate(nextPaymentDueDate)})`;
  return `Payment due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'} (${formatDate(nextPaymentDueDate)})`;
}

/** One debt as a list row, with its payments behind a toggle. */
export function DebtCard({
  debt,
  payments,
  currency,
  onEdit,
  onDelete,
  onAddPayment,
  onDeletePayment,
}: DebtCardProps) {
  const [showHistory, setShowHistory] = useState(false);
  const historyId = useId();

  const { outstandingAmount, percentPaidOff, isPaidOff, daysUntilDue, nextPaymentDueDate, status } =
    getDebtProgress(debt, payments);
  const debtPayments = payments
    .filter((p) => p.debtId === debt.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));

  const CategoryIcon = debtCategoryMeta[debt.category]?.icon;
  const due = dueText(isPaidOff, daysUntilDue, nextPaymentDueDate);
  const statusColor = `status.${isPaidOff ? 'safe' : status}`;

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
      <RecordHead
        icon={CategoryIcon}
        name={debt.lender}
        onOpen={() => onEdit(debt)}
        detail={
          <>
            <span>{debtCategoryMeta[debt.category]?.label ?? debt.category}</span>
            {' · '}
            <span>
              {debt.interestRate}% APR · Min. payment <CurrencyText amount={debt.minimumPayment} currency={currency} />
            </span>
          </>
        }
        value={
          <>
            <CurrencyText amount={outstandingAmount} currency={currency} /> owed
          </>
        }
        valueDetail={
          <>
            of <CurrencyText amount={debt.originalAmount} currency={currency} />
          </>
        }
        menu={
          <RowMenu
            label={`Actions for ${debt.lender}`}
            items={[
              { label: 'Edit debt', icon: EditOutlinedIcon, onSelect: () => onEdit(debt) },
              { label: 'Delete debt', icon: DeleteOutlineOutlinedIcon, onSelect: () => onDelete(debt), destructive: true },
            ]}
          />
        }
      />

      <Box sx={{ mt: 1.5, pl: { xs: 0, sm: 4.5 }, pr: { xs: 0, sm: 7 } }}>
        <Meter value={percentPaidOff} color={statusColor} label={`${debt.lender} paid off`} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3, rowGap: 0.5, mt: 1 }}>
          <StatusLabel color={statusColor}>{isPaidOff ? 'Paid off' : STATUS_LABELS[status]}</StatusLabel>
          <Typography variant="body2" color="textSecondary">
            {formatPercent(percentPaidOff)} paid
          </Typography>
          {due && (
            <Typography variant="body2" color="textSecondary">
              {due}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          <Button size="small" variant="outlined" onClick={() => onAddPayment(debt)}>
            Record payment
          </Button>
          <Button
            size="small"
            aria-expanded={showHistory}
            aria-controls={historyId}
            onClick={() => setShowHistory((v) => !v)}
          >
            {showHistory ? 'Hide' : 'Show'} {debtPayments.length} payment
            {debtPayments.length === 1 ? '' : 's'}
          </Button>
        </Box>
        <Box id={historyId}>
          {showHistory && (
            <EntryHistory
              entries={debtPayments}
              currency={currency}
              emptyMessage="No payments yet."
              noun="payment"
              onDelete={onDeletePayment}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}
