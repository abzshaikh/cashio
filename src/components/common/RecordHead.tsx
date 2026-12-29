import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { SvgIconComponent } from '@mui/icons-material';
import { RecordName } from './RecordName';

interface RecordHeadProps {
  icon?: SvgIconComponent;
  name: string;
  onOpen: () => void;
  detail: ReactNode;
  /** The figure the row is about. */
  value: ReactNode;
  valueDetail?: ReactNode;
  menu: ReactNode;
}

/**
 * The top line of a list row: name on the left, figure on the right. With
 * two lines of figures there isn't room for both on a phone, so the figures
 * drop below the name there rather than squeezing it.
 */
export function RecordHead({ icon: Icon, name, onOpen, detail, value, valueDetail, menu }: RecordHeadProps) {
  const stacksOnPhone = Boolean(valueDetail);
  return (
    <Box
      sx={{
        display: 'grid',
        columnGap: 2,
        alignItems: 'start',
        gridTemplateColumns: Icon ? '20px minmax(0, 1fr) auto auto' : 'minmax(0, 1fr) auto auto',
      }}
    >
      {Icon && <Icon fontSize="small" sx={{ color: 'text.secondary', mt: 0.25 }} />}
      <Box sx={{ minWidth: 0, gridColumn: stacksOnPhone ? { xs: 'span 2', sm: 'auto' } : 'auto' }}>
        <RecordName name={name} onOpen={onOpen} />
        <Typography variant="body2" color="textSecondary">
          {detail}
        </Typography>
      </Box>
      <Box
        sx={{
          textAlign: { xs: stacksOnPhone ? 'left' : 'right', sm: 'right' },
          ...(stacksOnPhone && {
            order: { xs: 1, sm: 0 },
            gridColumn: { xs: Icon ? '2 / -1' : '1 / -1', sm: 'auto' },
            mt: { xs: 1, sm: 0 },
            display: { xs: 'flex', sm: 'block' },
            alignItems: 'baseline',
            columnGap: 1,
          }),
        }}
      >
        <Typography component="p" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
          {value}
        </Typography>
        {valueDetail && (
          <Typography variant="body2" color="textSecondary" component="p" sx={{ whiteSpace: 'nowrap' }}>
            {valueDetail}
          </Typography>
        )}
      </Box>
      <Box sx={{ mt: -0.5, mr: -1 }}>{menu}</Box>
    </Box>
  );
}
