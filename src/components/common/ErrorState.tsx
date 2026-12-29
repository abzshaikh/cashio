import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  /** The raw error. Never shown; only copied when someone asks for it. */
  error?: Error | null;
}

export function ErrorState({
  title = 'We couldn’t load this',
  description = 'Your data is safe. Check your connection and try again.',
  onRetry,
  error,
}: ErrorStateProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const details = JSON.stringify(
      {
        message: error?.message,
        code: (error as { code?: string } | null | undefined)?.code,
        route: window.location.pathname,
        time: new Date().toISOString(),
      },
      null,
      2,
    );
    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Box
      role="alert"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        minHeight: 240,
        width: '100%',
        px: 3,
        py: 4,
      }}
    >
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, maxWidth: '48ch' }}>
        {description}
      </Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
        {error && (
          <Button variant="outlined" onClick={handleCopy}>
            {copied ? 'Copied details' : 'Copy error details'}
          </Button>
        )}
        {onRetry && (
          <Button variant="contained" onClick={onRetry}>
            Try again
          </Button>
        )}
      </Stack>
    </Box>
  );
}
