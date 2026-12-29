import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import MenuOutlinedIcon from '@mui/icons-material/MenuOutlined';
import { CoinloMark } from '../common/CoinloMark';
import { IconAction } from '../common/IconAction';
import { NotificationBell } from './NotificationBell';
import { QuickAddButton } from './QuickAddButton';
import { UserMenu } from './UserMenu';

/** Phone chrome only. On wider screens the sidebar holds all of this. */
export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <AppBar
      position="sticky"
      color="inherit"
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', height: 56, px: 1 }}>
        <IconAction label="Open menu" onClick={onMenuClick}>
          <MenuOutlinedIcon />
        </IconAction>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1, flex: 1 }}>
          <CoinloMark size={24} />
          <Typography variant="h4" component="span">
            Coinlo
          </Typography>
        </Box>
        <QuickAddButton compact />
        <NotificationBell />
        <UserMenu compact />
      </Box>
    </AppBar>
  );
}
