import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { RecordName } from '../common/RecordName';
import { RowMenu } from '../common/RowMenu';
import { CurrencyText } from '../common/CurrencyText';
import { formatDate } from '../../utils/formatDate';
import type { Receipt } from '../../types/receipt';
import type { Transaction } from '../../types/transaction';

interface ReceiptCardProps {
  receipt: Receipt;
  /** The transaction this receipt is linked to, if any — resolved by the
   * page (which already subscribes to the full ledger) rather than this
   * card doing its own lookup. */
  linkedTransaction: Transaction | null;
  currency?: string;
  onEdit: (receipt: Receipt) => void;
  onDelete: (receipt: Receipt) => void;
}

/** One receipt as a tile. Receipts are the one record here that people pick
 * out by its picture, so this list is a grid. */
export function ReceiptCard({ receipt, linkedTransaction, currency, onEdit, onDelete }: ReceiptCardProps) {
  const isImage = receipt.fileType.startsWith('image/');

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="a"
        href={receipt.downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`View receipt from ${receipt.merchant}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 160,
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          overflow: 'hidden',
          bgcolor: 'surfaceMuted',
          color: 'text.secondary',
          '&:hover': { borderColor: 'text.disabled' },
        }}
      >
        {isImage ? (
          <Box
            component="img"
            src={receipt.downloadUrl}
            alt={`Receipt from ${receipt.merchant}`}
            loading="lazy"
            sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
          />
        ) : (
          <PictureAsPdfOutlinedIcon sx={{ fontSize: 32 }} />
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0, pt: 1 }}>
          <RecordName name={receipt.merchant} onOpen={() => onEdit(receipt)} />
          <Typography variant="body2" color="textSecondary">
            {formatDate(receipt.date)}
          </Typography>
        </Box>
        <RowMenu
          label={`Actions for receipt from ${receipt.merchant}`}
          items={[
            { label: 'Edit receipt', icon: EditOutlinedIcon, onSelect: () => onEdit(receipt) },
            {
              label: 'Delete receipt',
              icon: DeleteOutlineOutlinedIcon,
              onSelect: () => onDelete(receipt),
              destructive: true,
            },
          ]}
        />
      </Box>
      <Typography component="p" sx={{ mt: 0.5, fontWeight: 600 }}>
        <CurrencyText amount={receipt.amount} currency={currency} />
      </Typography>
      {linkedTransaction && (
        <Typography variant="body2" color="textSecondary" noWrap sx={{ mt: 0.5 }}>
          Linked to{' '}
          <span>{linkedTransaction.description || linkedTransaction.merchant || linkedTransaction.type}</span>
        </Typography>
      )}
      {receipt.notes && (
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
          {receipt.notes}
        </Typography>
      )}
    </Box>
  );
}
