import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import UnfoldMoreOutlinedIcon from '@mui/icons-material/UnfoldMoreOutlined';
import { useAuth } from '../../context/AuthContext';
import { useColorMode } from '../../context/ColorModeContext';
import { useNotification } from '../../context/NotificationContext';
import { IconAction } from '../common/IconAction';
import { visuallyHidden } from '../../utils/visuallyHidden';

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
  }
  return email?.[0]?.toUpperCase() ?? 'U';
}

/** Account menu. A full row in the sidebar, just the avatar when compact. */
export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user, profile, logout } = useAuth();
  const { mode, toggleMode } = useColorMode();
  const { error: notifyError } = useNotification();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleOpen = (event: MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const displayName =
    profile && (profile.firstName || profile.lastName)
      ? `${profile.firstName} ${profile.lastName}`.trim()
      : (user?.displayName ?? '');

  const handleLogout = async () => {
    handleClose();
    try {
      await logout();
    } catch {
      notifyError('We couldn’t sign you out. Check your connection and try again.');
    }
  };

  const avatar = (
    <Avatar
      src={profile?.photoURL ?? undefined}
      alt=""
      aria-hidden
      sx={{ width: 28, height: 28, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 12, fontWeight: 600 }}
    >
      {getInitials(displayName, user?.email)}
    </Avatar>
  );
  const triggerProps = {
    'aria-haspopup': 'menu' as const,
    'aria-expanded': Boolean(anchorEl) || undefined,
    onClick: handleOpen,
  };

  return (
    <>
      {compact ? (
        <IconAction
          label="Open account menu"
          ariaLabel={`${getInitials(displayName, user?.email)}, open account menu`}
          {...triggerProps}
        >
          {avatar}
        </IconAction>
      ) : (
        <ButtonBase
          {...triggerProps}
          sx={{
            width: '100%',
            minHeight: 48,
            px: 1.5,
            mt: 0.5,
            gap: 1,
            borderRadius: 1,
            justifyContent: 'flex-start',
            textAlign: 'left',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          {avatar}
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
              {displayName || 'Account'}
            </Typography>
            <span style={visuallyHidden}>, open account menu</span>
          </Box>
          <UnfoldMoreOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
        </ButtonBase>
      )}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ vertical: compact ? 'bottom' : 'top', horizontal: compact ? 'right' : 'left' }}
        transformOrigin={{ vertical: compact ? 'top' : 'bottom', horizontal: compact ? 'right' : 'left' }}
      >
        <Box component="li" role="presentation" sx={{ px: 2, py: 1, maxWidth: 240 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
            {displayName || 'Account'}
          </Typography>
          <Typography variant="caption" color="textSecondary" noWrap sx={{ display: 'block' }}>
            {user?.email}
          </Typography>
        </Box>
        <Divider component="li" />
        <MenuItem
          onClick={() => {
            handleClose();
            navigate('/settings');
          }}
        >
          <ListItemIcon>
            <PersonOutlineOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2' } }}>Edit profile</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            toggleMode();
            handleClose();
          }}
        >
          <ListItemIcon>
            {mode === 'light' ? <DarkModeOutlinedIcon fontSize="small" /> : <LightModeOutlinedIcon fontSize="small" />}
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2' } }}>
            {mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          </ListItemText>
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2' } }}>Sign out</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
