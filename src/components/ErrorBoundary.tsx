import { Component, type ErrorInfo, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Centralized place to hook up error reporting later.
    console.error('Unhandled UI error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
    window.location.assign('/');
  };

  handleCopy = () => {
    const details = {
      message: this.state.error?.message,
      route: window.location.pathname,
      time: new Date().toISOString(),
    };
    // Nothing useful to do if the clipboard is blocked.
    navigator.clipboard?.writeText(JSON.stringify(details, null, 2)).catch(() => undefined);
  };

  render() {
    if (this.state.error) {
      return (
        <Box
          role="alert"
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', p: 3 }}
        >
          <Box sx={{ maxWidth: 440 }}>
            <Typography variant="h1">Something went wrong</Typography>
            <Typography color="textSecondary" sx={{ mt: 1, mb: 3 }}>
              We couldn’t show this page. Anything you’d already saved is safe.
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={this.handleCopy}>
                Copy error details
              </Button>
              <Button variant="contained" onClick={this.handleReset}>
                Reload Coinlo
              </Button>
            </Stack>
          </Box>
        </Box>
      );
    }
    return this.props.children;
  }
}
