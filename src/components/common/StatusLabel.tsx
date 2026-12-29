import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

interface StatusLabelProps {
  /** Any palette colour path, e.g. `status.over` or `success.main`. */
  color: string;
  children: ReactNode;
}

/** A coloured dot next to plain words. The words carry the meaning. */
export function StatusLabel({ color, children }: StatusLabelProps) {
  return (
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, typography: 'body2', whiteSpace: 'nowrap' }}
    >
      <Box
        component="span"
        aria-hidden
        sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }}
      />
      {children}
    </Box>
  );
}
