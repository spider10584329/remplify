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
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import AddIcon from '@mui/icons-material/Add';
import { useMuiToast } from '@/components/ui/MuiToastProvider';

type Employee = { id: number; username: string; displayName: string };
type Substitution = {
  id: number;
  date: string;
  status: string;
  reason: string | null;
  absentEmployee: { id: number; name: string };
  substituteEmployee: { id: number; name: string };
  offerLabel: string | null;
};

export default function AdminSubstitutionsPage() {
  const { showToast } = useMuiToast();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [substitutions, setSubstitutions] = useState<Substitution[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [absentEmployeeId, setAbsentEmployeeId] = useState('');
  const [substituteEmployeeId, setSubstituteEmployeeId] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/substitutions?date=${date}`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load');
      }
      setSubstitutions(data.substitutions);
      setEmployees(data.employees);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qDate = params.get('date');
    if (qDate) {
      setDate(qDate);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!absentEmployeeId || !substituteEmployeeId) {
      showToast('warning', 'Required', 'Select both absent employee and substitute');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/substitutions', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          absentEmployeeId: Number(absentEmployeeId),
          substituteEmployeeId: Number(substituteEmployeeId),
          date,
          reason,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to create');
      }
      setSubstitutions(data.substitutions);
      setAbsentEmployeeId('');
      setSubstituteEmployeeId('');
      setReason('');
      showToast('success', 'Substitution planned', 'Replacement candidate assigned');
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const substituteOptions = employees.filter((e) => String(e.id) !== absentEmployeeId);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        Substitutions
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Bring in replacement candidates to cover absent employees. The absent employee is
        marked automatically on the attendance register.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            New substitution
          </Typography>
          <Box component="form" onSubmit={handleCreate}>
            <Stack spacing={2}>
              <TextField
                label="Date"
                type="date"
                size="small"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ maxWidth: 200 }}
              />
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Absent employee"
                  value={absentEmployeeId}
                  onChange={(e) => setAbsentEmployeeId(e.target.value)}
                  required
                >
                  {employees.map((emp) => (
                    <MenuItem key={emp.id} value={String(emp.id)}>
                      {emp.displayName} ({emp.username})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Replacement candidate"
                  value={substituteEmployeeId}
                  onChange={(e) => setSubstituteEmployeeId(e.target.value)}
                  required
                  disabled={!absentEmployeeId}
                >
                  {substituteOptions.map((emp) => (
                    <MenuItem key={emp.id} value={String(emp.id)}>
                      {emp.displayName} ({emp.username})
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <TextField
                fullWidth
                size="small"
                label="Reason (optional)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<AddIcon />}
                  disabled={submitting}
                >
                  {submitting ? 'Saving…' : 'Assign substitute'}
                </Button>
              </Box>
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          <Typography variant="h6" fontWeight={600} sx={{ p: 2, pb: 0 }}>
            Planned substitutions
          </Typography>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : substitutions.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
              No substitutions for this date.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Absent</TableCell>
                    <TableCell>Substitute</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {substitutions.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell>{row.date}</TableCell>
                      <TableCell>{row.absentEmployee.name}</TableCell>
                      <TableCell>{row.substituteEmployee.name}</TableCell>
                      <TableCell>{row.reason ?? '—'}</TableCell>
                      <TableCell sx={{ textTransform: 'capitalize' }}>{row.status}</TableCell>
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
