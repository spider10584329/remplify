'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import CloseIcon from '@mui/icons-material/Close';
import GroupsIcon from '@mui/icons-material/Groups';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import { profileToFormDefaults } from '@/lib/workforce-types';
import type { AgentListItem } from '@/lib/admin-users-service';
import type { CompanyEmployeeItem } from '@/lib/admin-employees-service';
import type { CatalogEstablishment } from '@/lib/company-catalog-service';
import { CompanyCatalogFields } from '@/components/admin/CompanyCatalogFields';
type PendingUserRow = AgentListItem;

const emptyConfigureForm = {
  jobListing: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  addressNumber: '',
  addressStreet: '',
  addressCity: '',
  addressPostalCode: '',
  addressCountry: '',
  bankIban: '',
  bankBic: '',
  situation: 'temporary_worker',
  trainingName: '',
  hasDegree: true,
};

function displayName(row: CompanyEmployeeItem | PendingUserRow) {
  const first = row.profile?.firstName?.trim();
  const last = row.profile?.lastName?.trim();
  if (first || last) {
    return [first, last].filter(Boolean).join(' ');
  }
  return row.username ?? '—';
}

export default function AdminEmployeesPage() {
  const { showToast } = useMuiToast();
  const [tab, setTab] = useState(1);
  const [employees, setEmployees] = useState<CompanyEmployeeItem[]>([]);
  const [fromUserList, setFromUserList] = useState<PendingUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [configureOpen, setConfigureOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [catalog, setCatalog] = useState<CatalogEstablishment[]>([]);
  const [registerTarget, setRegisterTarget] = useState<PendingUserRow | null>(null);
  const [registerEstablishmentId, setRegisterEstablishmentId] = useState<number | ''>('');
  const [registerServiceId, setRegisterServiceId] = useState<number | ''>('');
  const [registerJobId, setRegisterJobId] = useState<number | ''>('');
  const [configureEstablishmentId, setConfigureEstablishmentId] = useState<number | ''>('');
  const [configureServiceId, setConfigureServiceId] = useState<number | ''>('');
  const [configureJobId, setConfigureJobId] = useState<number | ''>('');
  const [selected, setSelected] = useState<CompanyEmployeeItem | PendingUserRow | null>(null);
  const [selectedIsEmployee, setSelectedIsEmployee] = useState(true);
  const [configureForm, setConfigureForm] = useState(emptyConfigureForm);
  const [submitting, setSubmitting] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [missionsEmployee, setMissionsEmployee] = useState<CompanyEmployeeItem | null>(null);
  const [employeeMissions, setEmployeeMissions] = useState<
    Array<{
      id: number;
      date: string;
      startHour: number;
      endHour: number;
      status: string;
      jobTitle: string;
      establishment: string;
      period: string;
      offerStatus?: string;
    }>
  >([]);
  const [missionsLoading, setMissionsLoading] = useState(false);
  const [dismissOpen, setDismissOpen] = useState(false);
  const [dismissTarget, setDismissTarget] = useState<CompanyEmployeeItem | null>(null);
  const [dismissReason, setDismissReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/employees', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load');
      }
      setEmployees(data.employees);
      setFromUserList(data.fromUserList);
      if (data.catalog) {
        setCatalog(data.catalog);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filterEmployees = (rows: CompanyEmployeeItem[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => {
      const haystack = [
        row.username,
        row.jobListing,
        row.profile?.firstName,
        row.profile?.lastName,
        row.profile?.email,
        row.profile?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  };

  const filterPending = (rows: PendingUserRow[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => {
      const haystack = [
        row.username,
        row.profile?.firstName,
        row.profile?.lastName,
        row.profile?.email,
        row.profile?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  };

  const filteredEmployees = useMemo(() => filterEmployees(employees), [employees, search]);
  const filteredPending = useMemo(() => filterPending(fromUserList), [fromUserList, search]);

  const openConfigureEmployee = (row: CompanyEmployeeItem) => {
    setSelected(row);
    setSelectedIsEmployee(true);
    setConfigureForm(profileToFormDefaults(row.profile));
    if (row.catalogSelection) {
      setConfigureEstablishmentId(row.catalogSelection.establishmentId);
      setConfigureServiceId(row.catalogSelection.serviceId);
      setConfigureJobId(row.catalogSelection.jobId);
    } else {
      setConfigureEstablishmentId('');
      setConfigureServiceId('');
      setConfigureJobId('');
    }
    setConfigureOpen(true);
  };

  const openRegisterDialog = (row: PendingUserRow) => {
    setRegisterTarget(row);
    setRegisterEstablishmentId('');
    setRegisterServiceId('');
    setRegisterJobId('');
    setRegisterOpen(true);
  };

  const handleRegisterFromList = async (row: PendingUserRow, managerJobId: number) => {
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/employees/from-user/${row.id}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ managerJobId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      setEmployees(data.employees);
      setFromUserList(data.fromUserList);
      if (data.catalog) {
        setCatalog(data.catalog);
      }
      showToast('success', 'Registered', `${row.username} is now a company employee`);
      setRegisterOpen(false);
      setRegisterTarget(null);
      setRegisterEstablishmentId('');
      setRegisterServiceId('');
      setRegisterJobId('');
      setTab(0);
      if (configureOpen && selected?.id === row.id) {
        setConfigureOpen(false);
      }
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRegister = async () => {
    if (!registerTarget) return;
    if (!registerJobId) {
      showToast(
        'warning',
        'Selection required',
        'Choose establishment, service, and job from company settings'
      );
      return;
    }
    await handleRegisterFromList(registerTarget, registerJobId);
  };

  const handleSaveConfigure = async () => {
    if (!selected || !selectedIsEmployee) {
      showToast('warning', 'Register first', 'Register this user as a company employee before saving profile.');
      return;
    }
    if (!configureJobId) {
      showToast(
        'warning',
        'Selection required',
        'Choose establishment, service, and job from company settings'
      );
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/employees/${selected.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          managerJobId: configureJobId,
          contact: {
            firstName: configureForm.firstName,
            lastName: configureForm.lastName,
            email: configureForm.email,
            phone: configureForm.phone,
          },
          mailing: {
            number: configureForm.addressNumber,
            street: configureForm.addressStreet,
            city: configureForm.addressCity,
            postalCode: configureForm.addressPostalCode,
            country: configureForm.addressCountry,
          },
          bank: {
            iban: configureForm.bankIban,
            bic: configureForm.bankBic,
          },
          situation: configureForm.situation,
          training: {
            trainingName: configureForm.trainingName,
            hasDegree: configureForm.hasDegree,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      setEmployees(data.employees);
      setFromUserList(data.fromUserList);
      setConfigureOpen(false);
      showToast('success', 'Saved', 'Employee configuration updated');
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const openDismissDialog = (row: CompanyEmployeeItem) => {
    setDismissTarget(row);
    setDismissReason('');
    setDismissOpen(true);
  };

  const confirmDismissEmployee = async () => {
    if (!dismissTarget) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/employees/${dismissTarget.id}/dismiss`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: dismissReason.trim() || undefined }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to dismiss');
      }
      setEmployees(data.employees);
      setFromUserList(data.fromUserList);
      setDismissOpen(false);
      setDismissTarget(null);
      showToast(
        'success',
        'Dismissed',
        data.message ?? 'Employee removed from job role. Notifications sent.'
      );
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const openEmployeeMissions = async (row: CompanyEmployeeItem) => {
    setMissionsEmployee(row);
    setMissionsOpen(true);
    setMissionsLoading(true);
    setEmployeeMissions([]);
    try {
      const response = await fetch(`/api/admin/employees/${row.id}/missions`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load missions');
      }
      setEmployeeMissions(data.missions ?? []);
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
      setMissionsOpen(false);
    } finally {
      setMissionsLoading(false);
    }
  };

  const renderEmployeeTable = (rows: CompanyEmployeeItem[]) => {
    if (rows.length === 0) {
      return (
        <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
          No company employees yet. Register users from the &quot;From user list&quot; tab.
        </Typography>
      );
    }

    return (
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>UserID</TableCell>
              <TableCell>Job listing</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{displayName(row)}</TableCell>
                <TableCell>{row.username ?? '—'}</TableCell>
                <TableCell>{row.jobListing?.trim() || '—'}</TableCell>
                <TableCell>{row.profile?.email ?? '—'}</TableCell>
                <TableCell>{row.profile?.phone ?? '—'}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    {row.userId && (
                      <Tooltip title="View assigned missions">
                        <IconButton
                          size="small"
                          color="info"
                          onClick={() => openEmployeeMissions(row)}
                        >
                          <CalendarMonthOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Configure employee">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => openConfigureEmployee(row)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {(row.managerJobId || row.jobListing?.trim()) && (
                      <Tooltip title="Dismiss from job role">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => openDismissDialog(row)}
                        >
                          <PersonOffOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const renderUserListTable = (rows: PendingUserRow[]) => (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>UserID</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Phone</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                {fromUserList.length === 0
                  ? 'No users available. When agents register under your manager email, they appear here for employee registration.'
                  : 'No users match your search.'}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell sx={{ fontWeight: 500 }}>{displayName(row)}</TableCell>
                <TableCell>{row.username}</TableCell>
                <TableCell>{row.profile?.email ?? '—'}</TableCell>
                <TableCell>{row.profile?.phone ?? '—'}</TableCell>
                <TableCell>
                  <Chip
                    label={row.status === 'active' ? 'Active' : 'Pending approval'}
                    size="small"
                    color={row.status === 'active' ? 'success' : 'warning'}
                  />
                </TableCell>
                <TableCell align="right">
                  <Button
                    variant="contained"
                    size="small"
                    color="primary"
                    startIcon={<PersonAddAltIcon />}
                    disabled={submitting}
                    onClick={() => openRegisterDialog(row)}
                  >
                    Register as employee
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          Employees
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Official company employees live in a separate registry. Register from the user list,
          assign a job role, or dismiss from a role (email and SMS use profile contact details).
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab
            label={`Company employees (${employees.length})`}
            icon={<GroupsIcon />}
            iconPosition="start"
          />
          <Tab
            label={`From user list (${fromUserList.length})`}
            icon={<PersonAddAltIcon />}
            iconPosition="start"
          />
        </Tabs>
        <CardContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by name, username, email, phone, or job listing..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ mb: 2 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : tab === 0 ? (
            renderEmployeeTable(filteredEmployees)
          ) : (
            <>
              <Alert severity="info" sx={{ mb: 2 }}>
                These users registered under your manager email and are not yet in the company
                employee registry. Register them here and assign establishment, service, and job.
              </Alert>
              {renderUserListTable(filteredPending)}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={dismissOpen}
        onClose={() => !submitting && setDismissOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Dismiss from job role</DialogTitle>
        <DialogContent>
          {dismissTarget && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Remove <strong>{displayName(dismissTarget)}</strong> from the job role{' '}
                <strong>{dismissTarget.jobListing ?? dismissTarget.catalogSelection?.jobName}</strong>.
                They remain in the company employee registry without an assigned position.
              </Typography>
              <Alert severity="info">
                An email and SMS will be sent to the contact details saved in their profile.
              </Alert>
              <TextField
                label="Reason (optional)"
                fullWidth
                size="small"
                multiline
                minRows={2}
                value={dismissReason}
                onChange={(e) => setDismissReason(e.target.value)}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDismissOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmDismissEmployee}
            disabled={submitting}
          >
            Confirm dismissal
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={registerOpen}
        onClose={() => !submitting && setRegisterOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Register as company employee</DialogTitle>
        <DialogContent>
          {registerTarget && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                User: <strong>{displayName(registerTarget)}</strong> ({registerTarget.username})
              </Typography>
              <CompanyCatalogFields
                catalog={catalog}
                establishmentId={registerEstablishmentId}
                serviceId={registerServiceId}
                jobId={registerJobId}
                onEstablishmentChange={setRegisterEstablishmentId}
                onServiceChange={setRegisterServiceId}
                onJobChange={setRegisterJobId}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRegisterOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={submitting || !registerJobId}
            onClick={handleConfirmRegister}
          >
            {submitting ? 'Registering…' : 'Register employee'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={configureOpen}
        onClose={() => setConfigureOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', pr: 1 }}>
          {selectedIsEmployee ? 'Configure company employee' : 'User profile (preview)'}
          {selected && (
            <Typography variant="caption" color="text.secondary" display="block">
              {selected.username ?? '—'}
              {!selectedIsEmployee && ' — not yet a company employee'}
            </Typography>
          )}
          <IconButton onClick={() => setConfigureOpen(false)} size="small" sx={{ ml: 'auto' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {!selectedIsEmployee && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              This user is not in the company employee registry. Select establishment, service,
              and job below, then register.
            </Alert>
          )}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <CompanyCatalogFields
                  catalog={catalog}
                  establishmentId={configureEstablishmentId}
                  serviceId={configureServiceId}
                  jobId={configureJobId}
                  onEstablishmentChange={setConfigureEstablishmentId}
                  onServiceChange={setConfigureServiceId}
                  onJobChange={setConfigureJobId}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="First name"
                size="small"
                fullWidth
                value={configureForm.firstName}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, firstName: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Last name"
                size="small"
                fullWidth
                value={configureForm.lastName}
                onChange={(e) => setConfigureForm((f) => ({ ...f, lastName: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Email"
                size="small"
                fullWidth
                value={configureForm.email}
                onChange={(e) => setConfigureForm((f) => ({ ...f, email: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Phone"
                size="small"
                fullWidth
                value={configureForm.phone}
                onChange={(e) => setConfigureForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Mailing address
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Number"
                size="small"
                fullWidth
                value={configureForm.addressNumber}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, addressNumber: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                label="Street"
                size="small"
                fullWidth
                value={configureForm.addressStreet}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, addressStreet: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Postal code"
                size="small"
                fullWidth
                value={configureForm.addressPostalCode}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, addressPostalCode: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="City"
                size="small"
                fullWidth
                value={configureForm.addressCity}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, addressCity: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Country"
                size="small"
                fullWidth
                value={configureForm.addressCountry}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, addressCountry: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Bank information
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                label="IBAN"
                size="small"
                fullWidth
                value={configureForm.bankIban}
                onChange={(e) => setConfigureForm((f) => ({ ...f, bankIban: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="BIC"
                size="small"
                fullWidth
                value={configureForm.bankBic}
                onChange={(e) => setConfigureForm((f) => ({ ...f, bankBic: e.target.value }))}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                Professional
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Situation"
                size="small"
                fullWidth
                value={configureForm.situation}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, situation: e.target.value }))
                }
              >
                <MenuItem value="temporary_worker">Temporary worker</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Training"
                size="small"
                fullWidth
                value={configureForm.trainingName}
                onChange={(e) =>
                  setConfigureForm((f) => ({ ...f, trainingName: e.target.value }))
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={configureForm.hasDegree}
                    onChange={(e) =>
                      setConfigureForm((f) => ({ ...f, hasDegree: e.target.checked }))
                    }
                  />
                }
                label="Has training diploma / degree"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          {!selectedIsEmployee && selected && 'status' in selected && (
            <Button
              color="success"
              variant="outlined"
              startIcon={<PersonAddAltIcon />}
              disabled={submitting || !configureJobId}
              onClick={() => handleRegisterFromList(selected, configureJobId as number)}
              sx={{ mr: 'auto' }}
            >
              Register as company employee
            </Button>
          )}
          <Button onClick={() => setConfigureOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveConfigure}
            disabled={submitting || !selectedIsEmployee || !configureJobId}
          >
            Save configuration
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={missionsOpen}
        onClose={() => setMissionsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', pr: 1 }}>
          Assigned missions
          <IconButton onClick={() => setMissionsOpen(false)} size="small" aria-label="Close">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {missionsEmployee && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {displayName(missionsEmployee)} — {missionsEmployee.jobListing ?? 'No job listing'}
            </Typography>
          )}
          {missionsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : employeeMissions.length === 0 ? (
            <Typography color="text.secondary">
              No mission slots yet. Assign a candidate on a job offer to generate their schedule.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Hours</TableCell>
                    <TableCell>Job</TableCell>
                    <TableCell>Establishment</TableCell>
                    <TableCell>Period</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {employeeMissions.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{m.date}</TableCell>
                      <TableCell>
                        {String(m.startHour).padStart(2, '0')}:00 –{' '}
                        {String(m.endHour).padStart(2, '0')}:00
                      </TableCell>
                      <TableCell>{m.jobTitle}</TableCell>
                      <TableCell>{m.establishment}</TableCell>
                      <TableCell>{m.period}</TableCell>
                      <TableCell>
                        <Chip
                          label={m.status}
                          size="small"
                          sx={{ textTransform: 'capitalize' }}
                          color={
                            m.status === 'accepted'
                              ? 'success'
                              : m.status === 'pending'
                                ? 'warning'
                                : 'default'
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
