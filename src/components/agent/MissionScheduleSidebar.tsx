'use client';

import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import { useMuiToast } from '@/components/ui/MuiToastProvider';

type MissionItem = {
  id: number;
  offerId: number;
  date: string;
  startHour: number;
  endHour: number;
  status: string;
  jobTitle: string;
  establishment: string;
  period: string;
};

function formatHourRange(start: number, end: number) {
  return `${String(start).padStart(2, '0')}:00 – ${String(end).padStart(2, '0')}:00`;
}

const STATUS_COLOR: Record<string, 'warning' | 'success' | 'error' | 'default'> = {
  pending: 'warning',
  accepted: 'success',
  declined: 'error',
};

export function MissionScheduleSidebar() {
  const { showToast } = useMuiToast();
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/agent/missions', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load');
      }
      setMissions(data.missions);
    } catch {
      setMissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (missionId: number, status: 'accepted' | 'declined') => {
    setActingId(missionId);
    try {
      const response = await fetch(`/api/agent/missions/${missionId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      showToast(
        'success',
        status === 'accepted' ? 'Mission accepted' : 'Mission declined',
        status === 'accepted'
          ? 'The mission appears on your weekly calendar.'
          : 'The administrator has been notified.'
      );
      await load();
      window.dispatchEvent(new CustomEvent('remplify:missions-updated'));
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setActingId(null);
    }
  };

  const pendingCount = missions.filter((m) => m.status === 'pending').length;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        bgcolor: 'grey.50',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <CardContent
        sx={{
          p: 2.5,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          '&:last-child': { pb: 2.5 },
        }}
      >
        <Typography variant="subtitle1" fontWeight={700} color="primary.main" gutterBottom>
          Mission Remplify ({missions.length})
        </Typography>
        {pendingCount > 0 && (
          <Chip
            label={`${pendingCount} to confirm`}
            size="small"
            color="warning"
            sx={{ mb: 1.5, alignSelf: 'flex-start', fontWeight: 600 }}
          />
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : missions.length === 0 ? (
          <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 2 }}>
            No upcoming missions
          </Typography>
        ) : (
          <Stack spacing={1.5} sx={{ overflowY: 'auto', maxHeight: 360 }}>
            {missions.map((mission) => (
              <Box
                key={mission.id}
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: 'grey.200',
                  bgcolor: 'background.paper',
                }}
              >
                <Typography variant="body2" fontWeight={700} color="primary.main">
                  {mission.jobTitle}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {mission.establishment}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                  {mission.date} · {formatHourRange(mission.startHour, mission.endHour)}
                </Typography>
                <Chip
                  label={mission.status}
                  size="small"
                  color={STATUS_COLOR[mission.status] ?? 'default'}
                  sx={{ textTransform: 'capitalize', mb: mission.status === 'pending' ? 1 : 0 }}
                />
                {mission.status === 'pending' && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="contained"
                      disabled={actingId === mission.id}
                      onClick={() => respond(mission.id, 'accepted')}
                      sx={{ textTransform: 'none', flex: 1 }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      disabled={actingId === mission.id}
                      onClick={() => respond(mission.id, 'declined')}
                      sx={{ textTransform: 'none', flex: 1 }}
                    >
                      Decline
                    </Button>
                  </Stack>
                )}
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
