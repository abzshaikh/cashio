import { Link as RouterLink, NavLink, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import { isNavItemActive, navGroups, settingsNavItem } from '../../config/navConfig';
import { TOUCH } from '../../theme/theme';
import type { NavItem } from '../../types/nav';
import { CoinloMark } from '../common/CoinloMark';
import { NotificationBell } from './NotificationBell';
import { QuickAddButton } from './QuickAddButton';
import { UserMenu } from './UserMenu';

interface SidebarProps {
  onNavigate?: () => void;
  /** The phone drawer leaves out what its top bar already shows. */
  inDrawer?: boolean;
}

function NavRow({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  return (
    <ListItem disablePadding>
      <ListItemButton
        component={NavLink}
        to={item.path}
        end={item.path === '/'}
        onClick={onNavigate}
        selected={isNavItemActive(item, pathname)}
        sx={{
          minHeight: 36,
          py: 0,
          px: 1.5,
          borderRadius: 1,
          color: 'text.secondary',
          [TOUCH]: { minHeight: 44 },
          '&:hover': { color: 'text.primary' },
          '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'action.selected', color: 'primary.main' },
        }}
      >
        <ListItemIcon>
          <Icon fontSize="small" />
        </ListItemIcon>
        <ListItemText
          primary={item.label}
          slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 500 } } }}
          sx={{ my: 0 }}
        />
      </ListItemButton>
    </ListItem>
  );
}

export function Sidebar({ onNavigate, inDrawer = false }: SidebarProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pl: 3, pr: 1.5, pt: 2, pb: 1 }}>
        <Box
          component={RouterLink}
          to="/"
          onClick={onNavigate}
          sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 40, color: 'inherit', textDecoration: 'none' }}
        >
          <CoinloMark size={24} />
          <Typography variant="h3" component="span">
            Coinlo
          </Typography>
        </Box>
        {!inDrawer && <NotificationBell />}
      </Box>

      {!inDrawer && (
        <Box sx={{ px: 1.5, pt: 1, pb: 2 }}>
          <QuickAddButton />
        </Box>
      )}

      <Box component="nav" aria-label="Main" sx={{ flex: 1, overflowY: 'auto', px: 1.5, pb: 2 }}>
        {navGroups.map((group, index) => (
          <Box key={group.label ?? 'main'} sx={{ mt: index === 0 ? 0 : 2 }}>
            {group.label && (
              <Typography
                id={`nav-group-${index}`}
                variant="caption"
                component="p"
                color="textSecondary"
                sx={{ px: 1.5, pb: 0.5, fontWeight: 500 }}
              >
                {group.label}
              </Typography>
            )}
            <List disablePadding aria-labelledby={group.label ? `nav-group-${index}` : undefined}>
              {group.items.map((item) => (
                <NavRow key={item.path} item={item} onNavigate={onNavigate} />
              ))}
            </List>
          </Box>
        ))}
      </Box>

      <Box sx={{ px: 1.5, py: 1, borderTop: 1, borderColor: 'divider' }}>
        <List disablePadding aria-label="Settings">
          <NavRow item={settingsNavItem} onNavigate={onNavigate} />
        </List>
        {!inDrawer && <UserMenu />}
      </Box>
    </Box>
  );
}
