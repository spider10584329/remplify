'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dayjs } from 'dayjs';
import {
  PeriodRangeField,
  getDefaultPeriodRange,
} from '@/components/agent/PeriodRangeField';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import NightsStayOutlinedIcon from '@mui/icons-material/NightsStayOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import AddIcon from '@mui/icons-material/Add';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { CatalogEstablishment } from '@/lib/company-catalog-service';

type AgentOffer = {
  id: number;
  period: string;
  establishment: string;
  service: string;
  jobTitle: string;
  isUrgent?: boolean;
  shift?: string | null;
  myBid: { id: number; status: string } | null;
};
function FilterLabel({ children, help }: { children: React.ReactNode; help?: boolean }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.75 }}>
      <Typography variant="caption" fontWeight={600} color="text.secondary">
        {children}
      </Typography>
      {help && (
        <HelpOutlineIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
      )}
    </Stack>
  );
}

const selectFieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'grey.50',
    borderRadius: 1.5,
    fontSize: '0.875rem',
    '& fieldset': { borderColor: 'grey.300' },
    '&:hover fieldset': { borderColor: 'grey.400' },
  },
  '& .MuiSelect-select': {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    py: 1.25,
  },
};

const tableColumns = [
  { id: 'period', label: 'Period', icon: <CalendarMonthOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'establishment', label: 'Establishment', icon: <BusinessOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'service', label: 'Service', icon: <AccountTreeOutlinedIcon fontSize="small" />, sorted: true },
  { id: 'job', label: 'Job', icon: <PersonOutlineOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'status', label: 'Status', icon: <FolderOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'actions', label: 'Actions', icon: null, sorted: false },
] as const;

export default function AgentOffersPage() {
  const { showToast } = useMuiToast();
  const defaultPeriod = getDefaultPeriodRange();
  const [periodStart, setPeriodStart] = useState<Dayjs>(defaultPeriod.start);
  const [periodEnd, setPeriodEnd] = useState<Dayjs>(defaultPeriod.end);

  const [catalog, setCatalog] = useState<CatalogEstablishment[]>([]);
  const [establishmentId, setEstablishmentId] = useState<number | ''>('');
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');
  const [shift, setShift] = useState('all');
  const [status, setStatus] = useState('all');
  const [derogation, setDerogation] = useState('no');

  const [offers, setOffers] = useState<AgentOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [invitations, setInvitations] = useState<
    Array<{
      id: number;
      message: string | null;
      offer?: {
        establishment: string;
        service: string;
        jobTitle: string;
        period: string;
        visibility: string;
      };
    }>
  >([]);
  const [invitationsLoading, setInvitationsLoading] = useState(true);
  const [respondingId, setRespondingId] = useState<number | null>(null);

  const selectedEstablishment = useMemo(
    () => catalog.find((e) => e.id === establishmentId),
    [catalog, establishmentId]
  );
  const selectedService = useMemo(
    () => selectedEstablishment?.services.find((s) => s.id === serviceId),
    [selectedEstablishment, serviceId]
  );
  const selectedJobName = useMemo(
    () => selectedService?.jobs.find((j) => j.id === jobId)?.name ?? '',
    [selectedService, jobId]
  );
  const filterEstablishment = selectedEstablishment?.name ?? '';
  const filterService = selectedService?.name ?? '';
  const filterJob = selectedJobName;

  const loadInvitations = useCallback(async () => {
    setInvitationsLoading(true);
    try {
      const response = await fetch('/api/agent/invitations', { credentials: 'include' });
      const data = await response.json();
      if (response.ok && data.success) {
        setInvitations(data.invitations);
      }
    } finally {
      setInvitationsLoading(false);
    }
  }, []);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    try {
      const [offersRes, catalogRes] = await Promise.all([
        fetch('/api/agent/offers', { credentials: 'include' }),
        fetch('/api/agent/company-catalog', { credentials: 'include' }),
      ]);
      const offersData = await offersRes.json();
      const catalogData = await catalogRes.json();
      if (offersRes.ok && offersData.success) {
        setOffers(offersData.offers);
      }
      if (catalogRes.ok && catalogData.success) {
        setCatalog(catalogData.catalog);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([loadOffers(), loadInvitations()]);
  }, [loadOffers, loadInvitations]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const respondToInvitation = async (invitationId: number, action: 'accept' | 'decline') => {
    setRespondingId(invitationId);
    try {
      const response = await fetch(`/api/agent/invitations/${invitationId}/respond`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      showToast(
        'success',
        action === 'accept' ? 'Invitation accepted' : 'Invitation declined',
        data.message
      );
      await loadAll();
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setRespondingId(null);
    }
  };

  const filteredOffers = useMemo(() => {
    return offers.filter((offer) => {
      if (filterEstablishment && offer.establishment !== filterEstablishment) {
        return false;
      }
      if (filterService && offer.service !== filterService) {
        return false;
      }
      if (filterJob && offer.jobTitle !== filterJob) {
        return false;
      }
      if (shift !== 'all' && offer.shift !== shift) {
        return false;
      }
      if (status === 'applied' && !offer.myBid) {
        return false;
      }
      if (status === 'open' && offer.myBid) {
        return false;
      }
      return true;
    });
  }, [offers, filterEstablishment, filterService, filterJob, shift, status]);

  const applyToOffer = async (offerId: number) => {
    setApplyingId(offerId);
    try {
      const response = await fetch('/api/agent/offers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to apply');
      }
      showToast('success', 'Application sent', 'Your bid was submitted to the administrator');
      await loadAll();
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        alignItems={{ xs: 'flex-start', lg: 'center' }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'flex-start', md: 'baseline' }}
          flexWrap="wrap"
          gap={{ xs: 1, md: 2 }}
          sx={{ flex: 1 }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              letterSpacing: '0.04em',
              color: 'primary.main',
              textTransform: 'uppercase',
            }}
          >
            My offers
          </Typography>
          <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
            I consult and apply for available positions.
          </Typography>
          <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: 'warning.dark' }}>
            <ErrorOutlineOutlinedIcon sx={{ fontSize: 20, color: 'warning.main' }} />
            <Typography
              variant="body2"
              sx={{
                color: 'warning.dark',
                fontWeight: 600,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              I&apos;m completing my registration!
            </Typography>
          </Stack>
        </Stack>
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            borderColor: 'info.main',
            color: 'info.main',
            px: 2.5,
            whiteSpace: 'nowrap',
            '&:hover': {
              borderColor: 'info.dark',
              bgcolor: 'rgba(59, 130, 246, 0.04)',
            },
          }}
        >
          See more offers
        </Button>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'grey.300' }} />

      {(invitationsLoading || invitations.length > 0) && (
        <Card sx={{ mb: 3, p: 2, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.light' }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5, color: 'primary.main' }}>
            Job invitations for you
          </Typography>
          {invitationsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <Stack spacing={2}>
              {invitations.map((inv) => (
                <Box
                  key={inv.id}
                  sx={{
                    p: 2,
                    bgcolor: 'background.paper',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Typography variant="body2" fontWeight={600}>
                    {inv.offer?.jobTitle} — {inv.offer?.establishment}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {inv.offer?.period} · {inv.offer?.service}
                    {inv.offer?.visibility === 'invite_only' ? ' · Invite only' : ''}
                  </Typography>
                  {inv.message && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {inv.message}
                    </Typography>
                  )}
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      disabled={respondingId === inv.id}
                      onClick={() => respondToInvitation(inv.id, 'accept')}
                    >
                      Accept
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      disabled={respondingId === inv.id}
                      onClick={() => respondToInvitation(inv.id, 'decline')}
                    >
                      Decline
                    </Button>
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
        </Card>
      )}

      {/* Filters */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel>Period</FilterLabel>
          <PeriodRangeField
            startDate={periodStart}
            endDate={periodEnd}
            onChange={(start, end) => {
              setPeriodStart(start);
              setPeriodEnd(end);
            }}
            textFieldSx={selectFieldSx}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel help>Establishment</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={establishmentId === '' ? '' : String(establishmentId)}
            onChange={(e) => {
              const v = e.target.value;
              setEstablishmentId(v ? Number(v) : '');
              setServiceId('');
              setJobId('');
            }}
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <BusinessOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
            {catalog.map((est) => (
              <MenuItem key={est.id} value={String(est.id)}>
                {est.name}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel help>Service</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={serviceId === '' ? '' : String(serviceId)}
            onChange={(e) => {
              const v = e.target.value;
              setServiceId(v ? Number(v) : '');
              setJobId('');
            }}
            disabled={!establishmentId}
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <AccountTreeOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
            {(selectedEstablishment?.services ?? []).map((svc) => (
              <MenuItem key={svc.id} value={String(svc.id)}>
                {svc.name}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel>Job</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={jobId === '' ? '' : String(jobId)}
            onChange={(e) => {
              const v = e.target.value;
              setJobId(v ? Number(v) : '');
            }}
            disabled={!serviceId}
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <PersonOutlineOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
            {(selectedService?.jobs ?? []).map((j) => (
              <MenuItem key={j.id} value={String(j.id)}>
                {j.name}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel>Day/night shift</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <NightsStayOutlinedIcon fontSize="small" color="action" />
                  <span>{value === 'all' ? 'All' : String(value)}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="day">Day</MenuItem>
            <MenuItem value="night">Night</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel>Status</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <FolderOutlinedIcon fontSize="small" color="action" />
                  <span>{value === 'all' ? 'All' : String(value)}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="open">Open</MenuItem>
            <MenuItem value="applied">Applied</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
          <FilterLabel>Derogation from working hours</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={derogation}
            onChange={(e) => setDerogation(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <WarningAmberOutlinedIcon fontSize="small" color="action" />
                  <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="no">No</MenuItem>
            <MenuItem value="yes">Yes</MenuItem>
          </TextField>
        </Grid>
      </Grid>

      {/* Results table */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'grey.200',
          overflow: 'hidden',
        }}
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                {tableColumns.map((col) => (
                  <TableCell
                    key={col.id}
                    align={col.id === 'actions' ? 'right' : 'left'}
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      color: 'text.primary',
                      bgcolor: col.sorted ? 'grey.200' : 'grey.100',
                      borderBottom: '1px solid',
                      borderColor: 'grey.300',
                      py: 1.5,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                      {col.icon}
                      <span>{col.label}</span>
                      {col.sorted && <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />}
                    </Stack>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={tableColumns.length} sx={{ py: 8, textAlign: 'center' }}>
                    <CircularProgress size={32} />
                  </TableCell>
                </TableRow>
              ) : filteredOffers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={tableColumns.length}
                    sx={{ border: 0, py: 10, textAlign: 'center' }}
                  >
                    <Typography variant="body1" color="text.secondary">
                      No offers available matching these criteria.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredOffers.map((offer) => (
                  <TableRow key={offer.id} hover>
                    <TableCell>
                      {offer.period}
                      {offer.isUrgent && (
                        <Chip label="Urgent" size="small" color="error" sx={{ ml: 1 }} />
                      )}
                    </TableCell>
                    <TableCell>{offer.establishment}</TableCell>
                    <TableCell>{offer.service}</TableCell>
                    <TableCell>{offer.jobTitle}</TableCell>
                    <TableCell>
                      {offer.myBid ? (
                        <Chip
                          label={offer.myBid.status}
                          size="small"
                          color="info"
                          sx={{ textTransform: 'capitalize' }}
                        />
                      ) : (
                        <Chip label="Open" size="small" color="success" />
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {offer.myBid ? (
                        <Typography variant="caption" color="text.secondary">
                          Applied
                        </Typography>
                      ) : (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={applyingId === offer.id}
                          onClick={() => applyToOffer(offer.id)}
                        >
                          Apply
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
