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
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import GavelIcon from '@mui/icons-material/Gavel';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import BlockIcon from '@mui/icons-material/Block';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { CatalogEstablishment } from '@/lib/company-catalog-service';
import type { AgentListItem } from '@/lib/admin-users-service';
import {
  AgentProfileDetailDialog,
} from '@/components/admin/AgentProfileDetailDialog';
import Link from 'next/link';
import FormGroup from '@mui/material/FormGroup';
import { WEEKDAY_OPTIONS } from '@/lib/mission-schedule-types';
import { InviteCandidatesPanel } from '@/components/admin/InviteCandidatesPanel';
import RadioGroup from '@mui/material/RadioGroup';
import Radio from '@mui/material/Radio';
import FormLabel from '@mui/material/FormLabel';

type JobOfferRow = {
  id: number;
  establishment: string;
  service: string;
  jobTitle: string;
  period: string;
  status: string;
  visibility: string;
  isUrgent: boolean;
  bidCount: number;
  invitationCount?: number;
  selectedUser: { id: number; name: string } | null;
};

type BidRow = {
  id: number;
  userId: number;
  username: string;
  displayName: string;
  email: string | null;
  message: string | null;
  status: string;
  createdAt: string;
};

type OfferDetail = {
  id: number;
  establishment: string;
  service: string;
  jobTitle: string;
  period: string;
  shift: string | null;
  description: string | null;
  status: string;
  isUrgent: boolean;
  bids: BidRow[];
};

const OFFER_STATUS_COLOR: Record<string, 'success' | 'warning' | 'default'> = {
  open: 'success',
  filled: 'default',
  closed: 'warning',
};

const BID_STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  pending: 'warning',
  shortlisted: 'success',
  rejected: 'error',
  selected: 'success',
};

export default function AdminOffersPage() {
  const { showToast } = useMuiToast();
  const [offers, setOffers] = useState<JobOfferRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [bidsOpen, setBidsOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<number | null>(null);
  const [offerDetail, setOfferDetail] = useState<OfferDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [profileUser, setProfileUser] = useState<AgentListItem | null>(null);
  const [profileBid, setProfileBid] = useState<BidRow | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [pageTab, setPageTab] = useState(0);
  const [dismissOpen, setDismissOpen] = useState(false);
  const [dismissTarget, setDismissTarget] = useState<JobOfferRow | null>(null);
  const [dismissReason, setDismissReason] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JobOfferRow | null>(null);

  const [catalog, setCatalog] = useState<CatalogEstablishment[]>([]);
  const [formEstablishmentId, setFormEstablishmentId] = useState<number | ''>('');
  const [formServiceId, setFormServiceId] = useState<number | ''>('');
  const [formJobId, setFormJobId] = useState<number | ''>('');

  const [form, setForm] = useState({
    establishment: '',
    service: '',
    jobTitle: '',
    periodStart: new Date().toISOString().slice(0, 10),
    periodEnd: new Date().toISOString().slice(0, 10),
    shift: '',
    description: '',
    isUrgent: false,
    visibility: 'public' as 'public' | 'invite_only',
    weekdays: [1, 2, 3, 4, 5] as number[],
    startHour: 9,
    endHour: 17,
  });

  const formEstablishment = catalog.find((e) => e.id === formEstablishmentId);
  const formService = formEstablishment?.services.find((s) => s.id === formServiceId);
  const formJob = formService?.jobs.find((j) => j.id === formJobId);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [offersRes, catalogRes] = await Promise.all([
        fetch('/api/admin/offers', { credentials: 'include' }),
        fetch('/api/admin/company-catalog', { credentials: 'include' }),
      ]);
      const data = await offersRes.json();
      const catalogData = await catalogRes.json();
      if (!offersRes.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load offers');
      }
      setOffers(data.offers);
      if (catalogRes.ok && catalogData.success) {
        setCatalog(catalogData.catalog);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  const loadOfferDetail = async (offerId: number) => {
    setDetailLoading(true);
    try {
      const response = await fetch(`/api/admin/offers/${offerId}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load bids');
      }
      setOfferDetail(data.offer);
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
      setBidsOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const openBids = (offerId: number) => {
    setSelectedOfferId(offerId);
    setBidsOpen(true);
    setOfferDetail(null);
    loadOfferDetail(offerId);
  };

  const handleCreate = async () => {
    const establishment = formEstablishment?.name ?? form.establishment;
    const service = formService?.name ?? form.service;
    const jobTitle = formJob?.name ?? form.jobTitle;
    if (!establishment || !service || !jobTitle) {
      showToast('warning', 'Required', 'Select establishment, service, and job from company settings');
      return;
    }
    if (form.weekdays.length === 0 || form.endHour <= form.startHour) {
      showToast('warning', 'Schedule', 'Select at least one weekday and a valid hour range');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/offers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishment,
          service,
          jobTitle,
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          shift: form.shift || undefined,
          description: form.description || undefined,
          isUrgent: form.isUrgent,
          visibility: form.visibility,
          weeklySchedule: {
            weekdays: form.weekdays,
            startHour: form.startHour,
            endHour: form.endHour,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to create');
      }
      setOffers(data.offers);
      setCreateOpen(false);
      showToast('success', 'Posted', 'Job opening published for your company');
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const updateBid = async (bidId: number, status: 'shortlisted' | 'rejected') => {
    if (!selectedOfferId) return;
    try {
      const response = await fetch(
        `/api/admin/offers/${selectedOfferId}/bids/${bidId}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      setOfferDetail(data.offer);
      setOffers((prev) =>
        prev.map((o) => (o.id === selectedOfferId ? { ...o, bidCount: data.offer.bids.length } : o))
      );
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    }
  };

  const selectCandidate = async (bidId: number) => {
    if (!selectedOfferId) return;
    try {
      const response = await fetch(`/api/admin/offers/${selectedOfferId}/select`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bidId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed');
      }
      setOfferDetail(data.offer);
      await loadOffers();
      setProfileUser(null);
      setProfileBid(null);
      showToast(
        'success',
        'Selected',
        'Final candidate chosen. Mission slots and notifications (email, SMS, app) were sent.'
      );
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    }
  };

  const openBidderProfile = async (bid: BidRow) => {
    setProfileLoading(true);
    setProfileBid(bid);
    try {
      const response = await fetch(`/api/admin/users/${bid.userId}`, { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load profile');
      }
      setProfileUser(data.user);
    } catch (err) {
      setProfileBid(null);
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const closeBidderProfile = () => {
    setProfileUser(null);
    setProfileBid(null);
  };

  const handleProfileShortlist = async () => {
    if (!profileBid) return;
    await updateBid(profileBid.id, 'shortlisted');
    closeBidderProfile();
  };

  const handleProfileReject = async () => {
    if (!profileBid) return;
    await updateBid(profileBid.id, 'rejected');
    closeBidderProfile();
  };

  const handleProfileSelect = async () => {
    if (!profileBid) return;
    await selectCandidate(profileBid.id);
  };

  const filledOffers = offers.filter((o) => o.status === 'filled' && o.selectedUser);

  const openDismissDialog = (offer: JobOfferRow) => {
    setDismissTarget(offer);
    setDismissReason('');
    setDismissOpen(true);
  };

  const openDeleteDialog = (offer: JobOfferRow) => {
    setDeleteTarget(offer);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/offers/${deleteTarget.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to delete');
      }
      if (data.offers) {
        setOffers(data.offers);
      } else {
        await loadOffers();
      }
      if (selectedOfferId === deleteTarget.id) {
        setBidsOpen(false);
        setSelectedOfferId(null);
        setOfferDetail(null);
      }
      setDeleteOpen(false);
      setDeleteTarget(null);
      showToast('success', 'Deleted', data.message ?? 'Job opening removed');
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDismiss = async () => {
    if (!dismissTarget) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/offers/${dismissTarget.id}/dismiss`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: dismissReason.trim() || undefined }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to dismiss');
      }
      if (data.offers) {
        setOffers(data.offers);
      } else {
        await loadOffers();
      }
      setDismissOpen(false);
      setDismissTarget(null);
      showToast(
        'success',
        'Dismissed',
        data.message ?? 'Employee removed from position. Notifications sent.'
      );
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Job offers
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Post openings, hire or dismiss staff, and delete postings you no longer need.
            Dismissals notify employees by email and SMS using profile contact details.
          </Typography>
        </Box>
        {pageTab === 0 && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Post job opening
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card>
        <Tabs
          value={pageTab}
          onChange={(_, v) => setPageTab(v)}
          sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Recruitment" />
          <Tab label="Invite candidates" />
          <Tab label={`Dismissals (${filledOffers.length})`} />
        </Tabs>
        <CardContent sx={{ p: 0, '&:last-child': { pb: pageTab === 0 ? 0 : 2 } }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : pageTab === 1 ? (
            <InviteCandidatesPanel
              offers={offers}
              onInvited={() => loadOffers()}
            />
          ) : pageTab === 2 ? (
            filledOffers.length === 0 ? (
              <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
                No filled positions with an assigned employee. Dismiss staff hired through job
                offers that are currently marked as filled.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Period</TableCell>
                      <TableCell>Establishment</TableCell>
                      <TableCell>Service</TableCell>
                      <TableCell>Job</TableCell>
                      <TableCell>Assigned employee</TableCell>
                      <TableCell align="right">Dismiss</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filledOffers.map((offer) => (
                      <TableRow key={offer.id} hover>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{offer.period}</TableCell>
                        <TableCell>{offer.establishment}</TableCell>
                        <TableCell>{offer.service}</TableCell>
                        <TableCell>{offer.jobTitle}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>
                          {offer.selectedUser?.name ?? '—'}
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Dismiss from this position">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => openDismissDialog(offer)}
                              >
                                <PersonOffOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete job posting">
                              <IconButton
                                size="small"
                                color="inherit"
                                onClick={() => openDeleteDialog(offer)}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )
          ) : offers.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
              No job openings yet. Post your first position.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Period</TableCell>
                    <TableCell>Establishment</TableCell>
                    <TableCell>Service</TableCell>
                    <TableCell>Job</TableCell>
                    <TableCell>Bids</TableCell>
                    <TableCell>Visibility</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Selected</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {offers.map((offer) => (
                    <TableRow key={offer.id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {offer.period}
                        {offer.isUrgent && (
                          <Chip label="Urgent" size="small" color="error" sx={{ ml: 1 }} />
                        )}
                      </TableCell>
                      <TableCell>{offer.establishment}</TableCell>
                      <TableCell>{offer.service}</TableCell>
                      <TableCell>{offer.jobTitle}</TableCell>
                      <TableCell>{offer.bidCount}</TableCell>
                      <TableCell>
                        <Chip
                          label={offer.visibility === 'invite_only' ? 'Invite only' : 'Public'}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={offer.status}
                          size="small"
                          color={OFFER_STATUS_COLOR[offer.status] ?? 'default'}
                          sx={{ textTransform: 'capitalize' }}
                        />
                      </TableCell>
                      <TableCell>{offer.selectedUser?.name ?? '—'}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Review bids">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => openBids(offer.id)}
                            >
                              <GavelIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {offer.status === 'filled' && offer.selectedUser && (
                            <Tooltip title="Dismiss assigned employee">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => openDismissDialog(offer)}
                              >
                                <PersonOffOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Delete job posting">
                            <IconButton
                              size="small"
                              color="inherit"
                              onClick={() => openDeleteDialog(offer)}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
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

      <Dialog
        open={deleteOpen}
        onClose={() => !submitting && setDeleteOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Delete job posting</DialogTitle>
        <DialogContent>
          {deleteTarget && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Permanently delete{' '}
                <strong>
                  {deleteTarget.jobTitle} — {deleteTarget.establishment}
                </strong>{' '}
                ({deleteTarget.period})?
              </Typography>
              <Alert severity="warning">
                This removes all bids and mission slots linked to this posting. Substitution
                records will remain but will no longer reference this offer.
                {deleteTarget.selectedUser
                  ? ' The assigned employee is not notified automatically — dismiss them first if needed.'
                  : ''}
              </Alert>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={submitting}>
            Delete posting
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={dismissOpen}
        onClose={() => !submitting && setDismissOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Dismiss from position</DialogTitle>
        <DialogContent>
          {dismissTarget && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Remove <strong>{dismissTarget.selectedUser?.name}</strong> from{' '}
                <strong>
                  {dismissTarget.jobTitle} — {dismissTarget.establishment}
                </strong>
                . The opening will return to <em>open</em> status. Pending mission slots for this
                offer will be cancelled.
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
          <Button variant="contained" color="error" onClick={confirmDismiss} disabled={submitting}>
            Confirm dismissal
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Post job opening</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {catalog.length === 0 && (
              <Alert severity="warning">
                Register establishments, services, and jobs under{' '}
                <Link href="/admin/company-settings">Company settings</Link> before posting
                offers.
              </Alert>
            )}
            <TextField
              select
              label="Establishment"
              fullWidth
              size="small"
              required
              value={formEstablishmentId === '' ? '' : String(formEstablishmentId)}
              onChange={(e) => {
                const v = e.target.value;
                setFormEstablishmentId(v ? Number(v) : '');
                setFormServiceId('');
                setFormJobId('');
              }}
            >
              {catalog.map((est) => (
                <MenuItem key={est.id} value={String(est.id)}>
                  {est.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Service"
              fullWidth
              size="small"
              required
              disabled={!formEstablishmentId}
              value={formServiceId === '' ? '' : String(formServiceId)}
              onChange={(e) => {
                const v = e.target.value;
                setFormServiceId(v ? Number(v) : '');
                setFormJobId('');
              }}
            >
              {(formEstablishment?.services ?? []).map((svc) => (
                <MenuItem key={svc.id} value={String(svc.id)}>
                  {svc.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Job"
              fullWidth
              size="small"
              required
              disabled={!formServiceId}
              value={formJobId === '' ? '' : String(formJobId)}
              onChange={(e) => {
                const v = e.target.value;
                setFormJobId(v ? Number(v) : '');
              }}
            >
              {(formService?.jobs ?? []).map((job) => (
                <MenuItem key={job.id} value={String(job.id)}>
                  {job.name}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Period start"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={form.periodStart}
                onChange={(e) => setForm((f) => ({ ...f, periodStart: e.target.value }))}
              />
              <TextField
                label="Period end"
                type="date"
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                value={form.periodEnd}
                onChange={(e) => setForm((f) => ({ ...f, periodEnd: e.target.value }))}
              />
            </Stack>
            <TextField
              select
              label="Shift"
              fullWidth
              size="small"
              value={form.shift}
              onChange={(e) => {
                const shift = e.target.value;
                setForm((f) => ({
                  ...f,
                  shift,
                  ...(shift === 'day'
                    ? { weekdays: [1, 2, 3, 4, 5], startHour: 8, endHour: 17 }
                    : shift === 'night'
                      ? { weekdays: [1, 2, 3, 4, 5], startHour: 20, endHour: 24 }
                      : {}),
                }));
              }}
            >
              <MenuItem value="">Any</MenuItem>
              <MenuItem value="day">Day</MenuItem>
              <MenuItem value="night">Night</MenuItem>
            </TextField>
            <Box>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                Weekly work schedule
              </Typography>
              <FormGroup row sx={{ flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                {WEEKDAY_OPTIONS.map((day) => (
                  <FormControlLabel
                    key={day.value}
                    control={
                      <Checkbox
                        size="small"
                        checked={form.weekdays.includes(day.value)}
                        onChange={(e) => {
                          setForm((f) => ({
                            ...f,
                            weekdays: e.target.checked
                              ? [...f.weekdays, day.value].sort()
                              : f.weekdays.filter((d) => d !== day.value),
                          }));
                        }}
                      />
                    }
                    label={day.label}
                  />
                ))}
              </FormGroup>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Start hour"
                  type="number"
                  size="small"
                  fullWidth
                  inputProps={{ min: 0, max: 23 }}
                  value={form.startHour}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startHour: Number(e.target.value) }))
                  }
                />
                <TextField
                  label="End hour"
                  type="number"
                  size="small"
                  fullWidth
                  inputProps={{ min: 1, max: 24 }}
                  value={form.endHour}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endHour: Number(e.target.value) }))
                  }
                />
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                Mission slots are created on selected weekdays between these hours for the offer period.
              </Typography>
            </Box>
            <TextField
              label="Description"
              fullWidth
              size="small"
              multiline
              minRows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.isUrgent}
                  onChange={(e) => setForm((f) => ({ ...f, isUrgent: e.target.checked }))}
                />
              }
              label="Mark as urgent"
            />
            <Box>
              <FormLabel component="legend" sx={{ fontSize: '0.875rem', mb: 0.5 }}>
                Visibility
              </FormLabel>
              <RadioGroup
                value={form.visibility}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    visibility: e.target.value as 'public' | 'invite_only',
                  }))
                }
              >
                <FormControlLabel
                  value="public"
                  control={<Radio size="small" />}
                  label="Public — all agents can see and apply"
                />
                <FormControlLabel
                  value="invite_only"
                  control={<Radio size="small" />}
                  label="Invite only — visible only to invited candidates"
                />
              </RadioGroup>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} disabled={submitting || !formJobId}>
            Publish
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={bidsOpen}
        onClose={() => setBidsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', pr: 1 }}>
          Candidate bids
          <IconButton onClick={() => setBidsOpen(false)} size="small" aria-label="Close">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {detailLoading || !offerDetail ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                {offerDetail.jobTitle} — {offerDetail.establishment}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {offerDetail.period} · {offerDetail.service}
                {offerDetail.shift ? ` · ${offerDetail.shift} shift` : ''}
              </Typography>
              {offerDetail.description && (
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {offerDetail.description}
                </Typography>
              )}
              {offerDetail.bids.length === 0 ? (
                <Typography color="text.secondary">No bids yet.</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Candidate</TableCell>
                        <TableCell>Message</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="right">Assess</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {offerDetail.bids.map((bid) => (
                        <TableRow key={bid.id}>
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Box
                                component="button"
                                type="button"
                                onClick={() => openBidderProfile(bid)}
                                disabled={profileLoading && profileBid?.id === bid.id}
                                sx={{
                                  border: 'none',
                                  background: 'none',
                                  padding: 0,
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  color: 'primary.main',
                                  '&:hover': { textDecoration: 'underline' },
                                  '&:disabled': { cursor: 'wait', opacity: 0.7 },
                                }}
                              >
                                <Typography variant="body2" fontWeight={500} component="span">
                                  {bid.displayName}
                                </Typography>
                              </Box>
                              {profileLoading && profileBid?.id === bid.id && (
                                <CircularProgress size={14} />
                              )}
                            </Stack>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {bid.username}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 200 }}>
                            {bid.message ?? '—'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={bid.status}
                              size="small"
                              color={BID_STATUS_COLOR[bid.status] ?? 'default'}
                              sx={{ textTransform: 'capitalize' }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="View profile">
                                <IconButton
                                  size="small"
                                  color="info"
                                  aria-label="View candidate profile"
                                  onClick={() => openBidderProfile(bid)}
                                  disabled={profileLoading && profileBid?.id === bid.id}
                                >
                                  <VisibilityOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {offerDetail.status === 'open' && bid.status !== 'selected' && (
                                <>
                                  <Tooltip title="Shortlist">
                                    <IconButton
                                      size="small"
                                      color="success"
                                      onClick={() => updateBid(bid.id, 'shortlisted')}
                                    >
                                      <StarOutlineIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Reject">
                                    <IconButton
                                      size="small"
                                      color="error"
                                      onClick={() => updateBid(bid.id, 'rejected')}
                                    >
                                      <BlockIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Select as final candidate">
                                    <IconButton
                                      size="small"
                                      color="primary"
                                      onClick={() => selectCandidate(bid.id)}
                                    >
                                      <EmojiEventsIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <AgentProfileDetailDialog
        user={profileUser}
        open={Boolean(profileUser)}
        onClose={closeBidderProfile}
        actions={
          profileBid && offerDetail
            ? {
                bidStatus: profileBid.status,
                offerOpen: offerDetail.status === 'open',
                onShortlist: handleProfileShortlist,
                onReject: handleProfileReject,
                onSelect: handleProfileSelect,
              }
            : undefined
        }
      />
    </Box>
  );
}
