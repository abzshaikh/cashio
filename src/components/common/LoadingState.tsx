import { useEffect, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import { visuallyHidden } from '../../utils/visuallyHidden';

/** Anything quicker than this shows nothing at all, so fast loads don't flash. */
const LOADER_DELAY_MS = 100;

export type LoadingShape = 'rows' | 'dashboard' | 'form' | 'blank';

interface LoadingStateProps {
  /** Announced to screen readers; not shown. */
  message?: string;
  minHeight?: number | string;
  /** Which layout to stand in for. `blank` reserves space and nothing more. */
  shape?: LoadingShape;
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <Box>
      {Array.from({ length: rows }, (_, index) => (
        <Stack
          key={index}
          direction="row"
          spacing={2}
          sx={{
            alignItems: 'center',
            px: { xs: 2, sm: 3 },
            height: 64,
            borderTop: index === 0 ? 0 : 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Skeleton width={`${46 - (index % 3) * 8}%`} height={20} />
            <Skeleton width={`${28 - (index % 2) * 6}%`} height={16} />
          </Box>
          <Skeleton width={88} height={20} />
        </Stack>
      ))}
    </Box>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
      {children}
    </Paper>
  );
}

export function LoadingState({ message = 'Loading', minHeight = 240, shape = 'rows' }: LoadingStateProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), LOADER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Box role="status" aria-busy="true" sx={{ minHeight, width: '100%' }}>
      <span style={visuallyHidden}>{message}</span>
      {visible && shape === 'rows' && (
        <Frame>
          <SkeletonRows />
        </Frame>
      )}
      {visible && shape === 'dashboard' && (
        <Stack spacing={3}>
          <Frame>
            <Stack direction="row" spacing={4} sx={{ p: 3 }}>
              {[0, 1, 2, 3].map((key) => (
                <Box key={key} sx={{ flex: 1, display: { xs: key > 1 ? 'none' : 'block', sm: 'block' } }}>
                  <Skeleton width="60%" height={20} />
                  <Skeleton width="85%" height={32} />
                </Box>
              ))}
            </Stack>
          </Frame>
          <Frame>
            <Box sx={{ p: 3 }}>
              <Skeleton width={180} height={24} />
              <Skeleton variant="rounded" height={232} sx={{ mt: 2 }} />
            </Box>
          </Frame>
          <Frame>
            <SkeletonRows rows={4} />
          </Frame>
        </Stack>
      )}
      {visible && shape === 'form' && (
        <Stack spacing={3} sx={{ maxWidth: 640 }}>
          {[0, 1, 2, 3].map((key) => (
            <Box key={key}>
              <Skeleton width={96} height={20} />
              <Skeleton variant="rounded" height={40} />
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
