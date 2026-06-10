'use client';

import { useEffect, useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import { useAgentProfile } from '@/contexts/AgentProfileContext';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import SmsOutlinedIcon from '@mui/icons-material/SmsOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { isNotificationRowComplete } from '@/lib/agent-profile-completion';

type Channel = 'email' | 'sms' | 'app';

interface NotificationRow {
  id: string;
  label: string;
  showInfo?: boolean;
  defaultChannels: Channel[];
}

const NOTIFICATION_ROWS: NotificationRow[] = [
  { id: 'new-mission', label: 'New mission proposal', showInfo: true, defaultChannels: [] },
  { id: 'urgent-mission', label: 'New proposal for an urgent mission', showInfo: true, defaultChannels: [] },
  {
    id: 'accepted',
    label: 'Application accepted',
    showInfo: true,
    defaultChannels: ['email', 'sms'],
  },
  { id: 'rejected', label: 'Application rejected', showInfo: true, defaultChannels: [] },
  { id: 'cancellation', label: 'Mission cancellation', showInfo: true, defaultChannels: [] },
  { id: 'contract', label: 'New contract to be signed', showInfo: true, defaultChannels: [] },
  { id: 'reminder', label: 'Mission reminder', defaultChannels: ['email', 'sms'] },
  {
    id: 'substitution',
    label: 'Substitution assignment',
    showInfo: true,
    defaultChannels: ['email', 'sms'],
  },
  {
    id: 'dismissed',
    label: 'Dismissed from job role',
    showInfo: true,
    defaultChannels: ['email', 'sms'],
  },
  {
    id: 'invitation',
    label: 'Job invitation from manager',
    showInfo: true,
    defaultChannels: ['email', 'sms'],
  },
];

function ChannelToggle({
  channel,
  active,
  onClick,
}: {
  channel: Channel;
  active: boolean;
  onClick: () => void;
}) {
  const Icon =
    channel === 'email' ? EmailOutlinedIcon : channel === 'sms' ? SmsOutlinedIcon : NotificationsOutlinedIcon;

  return (
    <IconButton
      onClick={onClick}
      size="small"
      sx={{
        color: active ? 'primary.contrastText' : 'primary.main',
        bgcolor: active ? 'primary.main' : 'transparent',
        border: '1px solid',
        borderColor: 'primary.main',
        borderRadius: 1,
        width: 36,
        height: 36,
        '&:hover': {
          bgcolor: active ? 'primary.dark' : 'rgba(31, 41, 55, 0.06)',
        },
      }}
    >
      <Icon fontSize="small" />
    </IconButton>
  );
}

function buildDefaultSelections() {
  const initial: Record<string, Channel[]> = {};
  NOTIFICATION_ROWS.forEach((row) => {
    initial[row.id] = [...row.defaultChannels];
  });
  return initial;
}

export function NotificationPreferencesTab() {
  const { profile, loading, saving, saveProfile } = useAgentProfile();
  const [selections, setSelections] = useState<Record<string, Channel[]>>(buildDefaultSelections);

  useEffect(() => {
    if (!loading && Object.keys(profile.notificationPrefs).length > 0) {
      setSelections({
        ...buildDefaultSelections(),
        ...(profile.notificationPrefs as Record<string, Channel[]>),
      });
    }
  }, [loading, profile.notificationPrefs]);

  const toggleChannel = async (rowId: string, channel: Channel) => {
    const current = selections[rowId] || [];
    const next = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];
    const updated = { ...selections, [rowId]: next };
    setSelections(updated);
    await saveProfile({ notificationPrefs: updated });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Card
      elevation={0}
      sx={{
        maxWidth: 720,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        bgcolor: 'grey.50',
        opacity: saving ? 0.7 : 1,
        pointerEvents: saving ? 'none' : 'auto',
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Typography variant="subtitle1" fontWeight={700} color="primary.main" gutterBottom>
          Notification preferences
        </Typography>
        <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ mb: 3 }}>
          Choose precisely how you are notified of events that concern you.
        </Typography>

        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ border: 0, width: '45%' }} />
              <TableCell align="center" sx={{ border: 0, fontWeight: 700, color: 'primary.main' }}>
                E-MAIL
              </TableCell>
              <TableCell align="center" sx={{ border: 0, fontWeight: 700, color: 'primary.main' }}>
                SMS
              </TableCell>
              <TableCell align="center" sx={{ border: 0, fontWeight: 700, color: 'primary.main' }}>
                APP
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {NOTIFICATION_ROWS.map((row) => {
              const rowComplete = isNotificationRowComplete(selections[row.id]);

              return (
              <TableRow key={row.id}>
                <TableCell sx={{ border: 0, py: 1.25 }}>
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    {row.showInfo &&
                      (rowComplete ? (
                        <CheckCircleOutlineIcon sx={{ fontSize: 16, color: 'success.main' }} />
                      ) : (
                        <ErrorOutlineIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                      ))}
                    <Typography variant="body2">{row.label}</Typography>
                  </Stack>
                </TableCell>
                {(['email', 'sms', 'app'] as Channel[]).map((channel) => (
                  <TableCell key={channel} align="center" sx={{ border: 0, py: 1.25 }}>
                    <ChannelToggle
                      channel={channel}
                      active={(selections[row.id] || []).includes(channel)}
                      onClick={() => toggleChannel(row.id, channel)}
                    />
                  </TableCell>
                ))}
              </TableRow>
            );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
