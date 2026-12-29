import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Link from '@mui/material/Link';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { getPageLabel } from '../../config/navConfig';
import { PAGE_MAX_WIDTH } from '../../theme/theme';
import { useRecurringTransactionGenerator } from '../../hooks/useRecurringTransactionGenerator';
import { useNotificationSync } from '../../hooks/useNotificationSync';
import { usePageTitle } from '../../hooks/usePageTitle';

const SIDEBAR_WIDTH = 240;

export function AppLayout() {
  const theme = useTheme();
  const isNarrow = useMediaQuery(theme.breakpoints.down('sm'));
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  // Phase 14: checks for due recurring transactions once per session,
  // regardless of which page the user lands on first — see that hook's doc
  // comment for why this lives here rather than on a specific page.
  useRecurringTransactionGenerator();
  // Phase 35: same "once per session, regardless of landing page" shape,
  // for turning Phase 24's insight rules into persisted notifications.
  useNotificationSync();

  usePageTitle(getPageLabel(pathname));

  // A new page starts at its top, not wherever the last one was scrolled to.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, minHeight: '100vh' }}>
      <Link
        href="#main-content"
        sx={{
          position: 'fixed',
          top: 8,
          left: 8,
          zIndex: 'tooltip',
          px: 2,
          py: 1.5,
          borderRadius: 1,
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          typography: 'body2',
          '&:not(:focus)': { transform: 'translateY(-200%)' },
        }}
      >
        Skip to main content
      </Link>

      {isNarrow ? (
        <>
          <Topbar onMenuClick={() => setMenuOpen(true)} />
          <Drawer
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            slotProps={{ paper: { 'aria-label': 'Menu', sx: { width: 280 } } }}
          >
            <Sidebar inDrawer onNavigate={() => setMenuOpen(false)} />
          </Drawer>
        </>
      ) : (
        <Box
          component="aside"
          aria-label="Sidebar"
          sx={{
            width: SIDEBAR_WIDTH,
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            height: '100vh',
            bgcolor: 'background.paper',
            borderRight: 1,
            borderColor: 'divider',
          }}
        >
          <Sidebar />
        </Box>
      )}

      <Box component="main" id="main-content" tabIndex={-1} sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          sx={{
            width: '100%',
            maxWidth: PAGE_MAX_WIDTH,
            mx: 'auto',
            px: { xs: 2, sm: 4 },
            pt: { xs: 3, sm: 4 },
            pb: 8,
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
