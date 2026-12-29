import { Link as RouterLink, Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { CoinloMark } from '../common/CoinloMark';

export function AuthLayout() {
  return (
    <Box
      component="main"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: { xs: 'flex-start', sm: 'center' },
        gap: 3,
        minHeight: '100vh',
        bgcolor: 'background.default',
        px: 2,
        py: { xs: 4, sm: 6 },
      }}
    >
      <Link
        component={RouterLink}
        to="/"
        underline="none"
        color="inherit"
        aria-label="Coinlo home"
        sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 44 }}
      >
        <CoinloMark size={40} />
        <Typography variant="h2" component="span">
          Coinlo
        </Typography>
      </Link>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 416, p: { xs: 3, sm: 4 }, borderRadius: 1.5 }}>
        <Outlet />
      </Paper>
    </Box>
  );
}
