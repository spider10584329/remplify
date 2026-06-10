'use client';

import { useCallback, useEffect, useState } from 'react';
import IconButton from '@mui/material/IconButton';
import Badge from '@mui/material/Badge';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import Link from 'next/link';

type NotificationRow = {
  id: number;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  channels: string[];
};

export function AgentNotificationsBell() {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/agent/notifications', { credentials: 'include' });
      const data = await response.json();
      if (response.ok && data.success) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
    const onUpdate = () => load();
    window.addEventListener('remplify:missions-updated', onUpdate);
    const interval = setInterval(load, 60000);
    return () => {
      window.removeEventListener('remplify:missions-updated', onUpdate);
      clearInterval(interval);
    };
  }, [load]);

  const markRead = async (id: number) => {
    await fetch(`/api/agent/notifications/${id}`, {
      method: 'PATCH',
      credentials: 'include',
    });
    await load();
  };

  const open = Boolean(anchorEl);

  return (
    <>
      <IconButton
        color="inherit"
        onClick={(e) => {
          setAnchorEl(e.currentTarget);
          load();
        }}
        aria-label="Notifications"
      >
        <Badge badgeContent={unreadCount} color="error" max={99}>
          <NotificationsOutlinedIcon />
        </Badge>
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        PaperProps={{ sx: { width: 360, maxHeight: 420 } }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700}>
            Notifications
          </Typography>
        </Box>
        <Divider />
        {notifications.length === 0 ? (
          <MenuItem disabled>
            <Typography variant="body2" color="text.secondary">
              No notifications
            </Typography>
          </MenuItem>
        ) : (
          notifications.slice(0, 8).map((n) => (
            <MenuItem
              key={n.id}
              onClick={() => {
                if (!n.readAt) markRead(n.id);
              }}
              sx={{
                alignItems: 'flex-start',
                flexDirection: 'column',
                whiteSpace: 'normal',
                bgcolor: n.readAt ? 'transparent' : 'rgba(59, 130, 246, 0.06)',
              }}
            >
              <Typography variant="body2" fontWeight={600}>
                {n.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {n.body}
              </Typography>
              {n.channels.length > 0 && (
                <Typography variant="caption" color="info.main" sx={{ mt: 0.5 }}>
                  Sent via: {n.channels.join(', ')}
                </Typography>
              )}
            </MenuItem>
          ))
        )}
        <Divider />
        <MenuItem component={Link} href="/agent/schedule" onClick={() => setAnchorEl(null)}>
          <Typography variant="body2" color="info.main" fontWeight={600}>
            Open My schedule
          </Typography>
        </MenuItem>
      </Menu>
    </>
  );
}
