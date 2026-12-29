import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '@mui/material/Badge';
import Popover from '@mui/material/Popover';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ButtonBase from '@mui/material/ButtonBase';
import Button from '@mui/material/Button';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import { IconAction } from '../common/IconAction';
import { visuallyHidden } from '../../utils/visuallyHidden';
import { useNotifications } from '../../hooks/useNotifications';
import { useNotification } from '../../context/NotificationContext';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { formatRelative } from '../../utils/formatDate';
import { INSIGHT_SEVERITY_META } from '../../config/insightSeverityMeta';
import type { AppNotification } from '../../types/notification';

/** How many of the most recent notifications the popover shows — a full
 * history view isn't part of this phase's scope (see PHASE_LOG.md's Phase
 * 35 known limitations); "View all insights" links to the always-fresh,
 * unlimited `InsightsPage` instead. */
const MAX_VISIBLE = 20;

/**
 * Phase 35: the bell icon in `Topbar` — was a static, non-functional
 * placeholder since Phase 1. Reads notifications `useNotificationSync`
 * (mounted once in `AppLayout`) has already written, shows an unread-count
 * badge, and lets the user mark one/all read, delete one, or jump to the
 * page an alert is about (`actionPath`, same convention `InsightsPage`'s
 * own action buttons use).
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const { notifications } = useNotifications();
  const { error: notifyError } = useNotification();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const list = notifications ?? [];
  const unreadCount = list.filter((n) => !n.read).length;
  const visible = list.slice(0, MAX_VISIBLE);

  const handleOpen = (event: MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleSelect = async (notification: AppNotification) => {
    handleClose();
    if (!notification.read) {
      try {
        await markNotificationRead(notification.id);
      } catch {
        notifyError('We couldn’t mark that as read. Check your connection and try again.');
      }
    }
    if (notification.actionPath) navigate(notification.actionPath);
  };

  const handleDelete = async (event: MouseEvent, notification: AppNotification) => {
    event.stopPropagation();
    try {
      await deleteNotification(notification.id);
    } catch {
      notifyError('We couldn’t delete notification. Check your connection and try again.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(list);
    } catch {
      notifyError('We couldn’t mark them all as read. Check your connection and try again.');
    }
  };

  return (
    <>
      <IconAction
        label="Show notifications"
        ariaLabel={unreadCount > 0 ? `Notifications, ${unreadCount > 99 ? '99+' : unreadCount} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchorEl) || undefined}
        onClick={handleOpen}
      >
        <Badge badgeContent={unreadCount} color="error" max={99}>
          <NotificationsNoneOutlinedIcon />
        </Badge>
      </IconAction>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': 'Notifications', sx: { width: 384, maxWidth: 'calc(100vw - 32px)' } } }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            pl: 2,
            pr: 1,
            py: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="h4" component="h2">
            Notifications
          </Typography>
          <Button size="small" disabled={unreadCount === 0} onClick={handleMarkAllRead}>
            Mark all as read
          </Button>
        </Stack>

        {visible.length === 0 ? (
          <Box sx={{ px: 3, py: 4, textAlign: 'center' }}>
            <Typography variant="h4" component="p">
              You’re all caught up
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
              Alerts about budgets, bills and unusual spending show up here.
            </Typography>
          </Box>
        ) : (
          <Box component="ul" sx={{ maxHeight: 420, overflowY: 'auto', listStyle: 'none', m: 0, p: 0 }}>
            {visible.map((notification) => (
              <Box
                component="li"
                key={notification.id}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  '& + &': { borderTop: 1, borderColor: 'divider' },
                }}
              >
                <ButtonBase
                  onClick={() => handleSelect(notification)}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'flex-start',
                    gap: 1.5,
                    pl: 2,
                    py: 1.5,
                    textAlign: 'left',
                    '&:hover': { bgcolor: 'action.hover' },
                    '&:focus-visible': { outlineOffset: '-2px' },
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 8,
                      height: 8,
                      mt: 0.75,
                      flexShrink: 0,
                      borderRadius: '50%',
                      bgcolor: notification.read
                        ? 'transparent'
                        : `${INSIGHT_SEVERITY_META[notification.severity].alertSeverity}.main`,
                    }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    {!notification.read && <span style={visuallyHidden}>Unread: </span>}
                    <Typography variant="body2" sx={{ fontWeight: notification.read ? 400 : 600 }}>
                      {notification.title}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {notification.message}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" component="p" sx={{ mt: 0.5 }}>
                      {formatRelative(notification.createdAt)}
                    </Typography>
                  </Box>
                </ButtonBase>
                <IconAction
                  label="Delete notification"
                  ariaLabel={`Delete notification: ${notification.title}`}
                  size="small"
                  onClick={(event) => handleDelete(event, notification)}
                  sx={{ m: 1 }}
                >
                  <CloseOutlinedIcon fontSize="small" />
                </IconAction>
              </Box>
            ))}
          </Box>
        )}

        <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider' }}>
          <Button
            fullWidth
            onClick={() => {
              handleClose();
              navigate('/insights');
            }}
          >
            View all insights
          </Button>
        </Box>
      </Popover>
    </>
  );
}
