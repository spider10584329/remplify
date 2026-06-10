'use client';

import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import Link from 'next/link';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { AttendanceStatus } from '@/lib/workforce-types';

type AttendanceRow = {
  employeeId: number;
  userId: number | null;
  username: string;
  displayName: string;
  email: string | null;
  jobListing: string | null;
  status: AttendanceStatus;
  notes: string | null;
  substitute: {
    id: number;
    substituteEmployeeId: number;
    substituteName: string;
  } | null;
};

const STATUS_COLORS: Record<
  AttendanceStatus,
  'success' | 'error' | 'warning' | 'default'
> = {
  present: 'success',
  absent: 'error',
  late: 'warning',
  on_leave: 'default',
};

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  on_leave: 'On leave',
};

export default function AdminAttendancePage() {
  const { showToast } = useMuiToast();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/attendance?date=${date}`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load attendance');
      }
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (employeeId: number, status: AttendanceStatus) => {
    setSavingId(employeeId);
    try {
      const response = await fetch('/api/admin/attendance', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId, date, status }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to update');
      }
      setRows(data.rows);
      showToast('success', 'Updated', `Marked as ${STATUS_LABELS[status]}`);
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingId(null);
    }
  };

  const absentCount = rows.filter((r) => r.status === 'absent').length;

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        Attendance
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Check daily attendance for company employees. Mark absences and assign substitutes
        from the Substitutions page.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ sm: 'center' }}
            justifyContent="space-between"
          >
            <TextField
              label="Date"
              type="date"
              size="small"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: 180 }}
            />
            <Stack direction="row" spacing={2} alignItems="center">
              <Chip label={`${rows.length} employees`} size="small" />
              <Chip
                label={`${absentCount} absent`}
                size="small"
                color={absentCount > 0 ? 'error' : 'default'}
              />
              {absentCount > 0 && (
                <Button
                  component={Link}
                  href={`/admin/substitutions?date=${date}`}
                  variant="outlined"
                  size="small"
                  startIcon={<SwapHorizIcon />}
                >
                  Assign substitutes
                </Button>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : rows.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
              No company employees yet. Register employees from the Employees page.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>UserID</TableCell>
                    <TableCell>Job listing</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Substitute</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.employeeId} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{row.displayName}</TableCell>
                      <TableCell>{row.username}</TableCell>
                      <TableCell>{row.jobListing?.trim() || '—'}</TableCell>
                      <TableCell>{row.email ?? '—'}</TableCell>
                      <TableCell>
                        <Chip
                          label={STATUS_LABELS[row.status]}
                          size="small"
                          color={STATUS_COLORS[row.status]}
                        />
                      </TableCell>
                      <TableCell>
                        {row.substitute ? (
                          <Typography variant="body2">{row.substitute.substituteName}</Typography>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Mark present">
                            <span>
                              <IconButton
                                size="small"
                                color="success"
                                disabled={savingId === row.employeeId}
                                onClick={() => setStatus(row.employeeId, 'present')}
                              >
                                <CheckCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Mark absent">
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={savingId === row.employeeId}
                                onClick={() => setStatus(row.employeeId, 'absent')}
                              >
                                <PersonOffOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
