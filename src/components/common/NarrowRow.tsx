import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

interface NarrowRowProps {
  title: ReactNode;
  detail: ReactNode;
  /** Right-aligned figure. */
  value?: ReactNode;
  valueDetail?: ReactNode;
  /** Makes the row's text one big button. */
  onOpen?: () => void;
  menu?: ReactNode;
}

/** A table row on a phone or tablet: two lines on the left, the figure on the right. */
export function NarrowRow({ title, detail, value, valueDetail, onOpen, menu }: NarrowRowProps) {
  const content = (
    <>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 500, color: onOpen ? 'primary.main' : 'text.primary' }}>
          {title}
        </Typography>
        <Typography variant="body2" color="textSecondary" noWrap>
          {detail}
        </Typography>
      </Box>
      {(value || valueDetail) && (
        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
          <Typography component="p">{value}</Typography>
          {valueDetail && (
            <Typography variant="body2" color="textSecondary">
              {valueDetail}
            </Typography>
          )}
        </Box>
      )}
    </>
  );
  const layout = { display: 'flex', alignItems: 'flex-start', gap: 2, flex: 1, minWidth: 0, py: 1.5, pl: { xs: 2, sm: 3 } } as const;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', pr: menu ? 0.5 : { xs: 2, sm: 3 } }}>
      {onOpen ? (
        <ButtonBase onClick={onOpen} sx={{ ...layout, textAlign: 'left', '&:focus-visible': { outlineOffset: '-2px' } }}>
          {content}
        </ButtonBase>
      ) : (
        <Box sx={layout}>{content}</Box>
      )}
      {menu}
    </Box>
  );
}
