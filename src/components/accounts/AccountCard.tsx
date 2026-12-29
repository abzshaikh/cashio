import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Meter } from '../common/Meter';
import { RecordHead } from '../common/RecordHead';
import { RowMenu } from '../common/RowMenu';
import { StatusLabel } from '../common/StatusLabel';
import { CurrencyText } from '../common/CurrencyText';
import { accountTypeMeta, accountStatusMeta } from '../../config/accountTypes';
import { maskAccountNumber } from '../../utils/accountFormatting';
import { getCreditCardProgress, type CreditCardStatus } from '../../utils/creditCardCalculations';
import { formatPercent } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import type { Account } from '../../types/account';

interface AccountCardProps {
  account: Account;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}

const CREDIT_CARD_STATUS_LABELS: Record<CreditCardStatus, string> = {
  safe: 'Utilization healthy',
  warning: 'Utilization elevated',
  nearLimit: 'Near credit limit',
  over: 'Over credit limit',
};

/** One account as a list row, with a credit meter when it has a limit. */
export function AccountCard({ account, onEdit, onDelete }: AccountCardProps) {
  const typeMeta = accountTypeMeta[account.type];
  const Icon = typeMeta.icon;

  // Only a credit_card account with a real credit limit gets the
  // utilization block below — a credit_card account created before Phase
  // 18 (or one that just hasn't had a limit entered yet) falls back to
  // looking like any other account.
  const creditProgress =
    account.type === 'credit_card' && account.creditLimit
      ? getCreditCardProgress({
          currentBalance: account.currentBalance,
          creditLimit: account.creditLimit,
          statementDay: account.statementDay ?? null,
          paymentDueDay: account.paymentDueDay ?? null,
        })
      : null;

  const details = [
    typeMeta.label,
    account.institution,
    account.accountNumber && maskAccountNumber(account.accountNumber),
    account.status !== 'active' && accountStatusMeta[account.status].label,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Box sx={{ px: { xs: 2, sm: 3 }, py: 1.5 }}>
      <RecordHead
        icon={Icon}
        name={account.name}
        onOpen={() => onEdit(account)}
        detail={details}
        value={<CurrencyText amount={account.currentBalance} currency={account.currency} />}
        menu={
          <RowMenu
            label={`Actions for ${account.name}`}
            items={[
              { label: 'Edit account', icon: EditOutlinedIcon, onSelect: () => onEdit(account) },
              {
                label: 'Delete account',
                icon: DeleteOutlineOutlinedIcon,
                onSelect: () => onDelete(account),
                destructive: true,
              },
            ]}
          />
        }
      />

      {creditProgress && (
        <Box sx={{ pl: 4.5, pr: { xs: 0, sm: 7 }, mt: 1, pb: 0.5 }}>
          <Meter
            value={creditProgress.utilization}
            color={`status.${creditProgress.status}`}
            label={`${account.name} credit used`}
          />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 0.5, mt: 1 }}>
            <StatusLabel color={`status.${creditProgress.status}`}>
              {CREDIT_CARD_STATUS_LABELS[creditProgress.status]}
            </StatusLabel>
            <Typography variant="body2" color="textSecondary">
              <CurrencyText amount={creditProgress.debt} currency={account.currency} /> owed of{' '}
              <CurrencyText amount={account.creditLimit ?? 0} currency={account.currency} /> limit
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {formatPercent(creditProgress.utilization)} used
            </Typography>
            {creditProgress.daysUntilPaymentDue !== null && creditProgress.nextPaymentDueDate && (
              <Typography variant="body2" color="textSecondary">
                {creditProgress.daysUntilPaymentDue === 0
                  ? `Payment due today (${formatDate(creditProgress.nextPaymentDueDate)})`
                  : `Payment due in ${creditProgress.daysUntilPaymentDue} day${
                      creditProgress.daysUntilPaymentDue === 1 ? '' : 's'
                    } (${formatDate(creditProgress.nextPaymentDueDate)})`}
              </Typography>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}
