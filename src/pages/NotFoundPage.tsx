import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <Box
      component="main"
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', p: 3 }}
    >
      <Box sx={{ maxWidth: 440 }}>
        <Typography variant="h1">There’s no page here</Typography>
        <Typography color="textSecondary" sx={{ mt: 1, mb: 3 }}>
          The link may be old or mistyped. Your records are where you left them.
        </Typography>
        <Button component={RouterLink} to="/" variant="contained">
          Go to Coinlo
        </Button>
      </Box>
    </Box>
  );
}
