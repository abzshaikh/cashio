import { useId, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface PanelProps {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  /** Lets rows run edge to edge so their hairlines meet the frame. */
  flush?: boolean;
}

/** The one raised surface used for a titled block of content. */
export function Panel({ title, description, action, children, flush = false }: PanelProps) {
  const titleId = useId();
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby={titleId}
      sx={{ borderRadius: 1.5, height: '100%', overflow: 'hidden' }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: description ? 'flex-start' : 'center',
          justifyContent: 'space-between',
          gap: 2,
          px: { xs: 2, sm: 3 },
          pt: 2,
          pb: flush ? 2 : 1,
          minHeight: 56,
          borderBottom: flush ? 1 : 0,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography id={titleId} variant="h4" component="h2">
            {title}
          </Typography>
          {description && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, maxWidth: '70ch' }}>
              {description}
            </Typography>
          )}
        </Box>
        {action && <Box sx={{ flexShrink: 0, my: -0.5, '& > .MuiButton-text': { mr: -1.5 } }}>{action}</Box>}
      </Box>
      <Box sx={flush ? undefined : { px: { xs: 2, sm: 3 }, pb: 3, pt: 1 }}>{children}</Box>
    </Paper>
  );
}
