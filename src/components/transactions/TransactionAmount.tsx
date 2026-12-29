import Box from '@mui/material/Box';
import { CurrencyText } from '../common/CurrencyText';
import { getSignedAmount } from '../../utils/transactionDisplay';
import type { Transaction } from '../../types/transaction';

/**
 * Money in is green with a plus. Money out is plain ink with a minus: most
 * rows are spending, and a page of red would say something is wrong.
 */
export function TransactionAmount({ transaction, currency }: { transaction: Transaction; currency?: string }) {
  const amount = getSignedAmount(transaction);
  return (
    <Box
      component="span"
      sx={{
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: transaction.type !== 'transfer' && amount > 0 ? 'success.main' : 'text.primary',
      }}
    >
      <CurrencyText
        amount={amount}
        currency={currency}
        signDisplay={transaction.type === 'transfer' ? 'never' : 'exceptZero'}
      />
    </Box>
  );
}
