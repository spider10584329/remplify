'use client';

import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import SearchIcon from '@mui/icons-material/Search';
import SendIcon from '@mui/icons-material/Send';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { AgentListItem } from '@/lib/admin-users-service';
import {
  AgentAvatar,
  AgentProfileDetailDialog,
  displayAgentName,
} from '@/components/admin/AgentProfileDetailDialog';

type OfferOption = {
  id: number;
  jobTitle: string;
  establishment: string;
  period: string;
  status: string;
  visibility: string;
};

type InvitationRow = {
  id: number;
  userId: number;
  displayName: string;
  username: string;
  status: string;
  bidId: number | null;
};

export function InviteCandidatesPanel({
  offers,
  onInvited,
}: {
  offers: OfferOption[];
  onInvited?: () => void;
}) {
  const { showToast } = useMuiToast();
  const openOffers = offers.filter((o) => o.status === 'open');

  const [offerId, setOfferId] = useState<number | ''>('');
  const [search, setSearch] = useState('');
  const [trainingFilter, setTrainingFilter] = useState('');
  const [candidates, setCandidates] = useState<AgentListItem[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [inviteMessage, setInviteMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [profileUser, setProfileUser] = useState<AgentListItem | null>(null);

  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (trainingFilter.trim()) params.set('training', trainingFilter.trim());
      const response = await fetch(`/api/admin/offers/invite-candidates?${params}`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Search failed');
      }
      setCandidates(data.users);
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setCandidatesLoading(false);
    }
  }, [search, trainingFilter, showToast]);

  const loadInvitations = useCallback(async (id: number) => {
    setInvitationsLoading(true);
    try {
      const response = await fetch(`/api/admin/offers/${id}/invitations`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load invitations');
      }
      setInvitations(data.invitations);
    } catch (err) {
      setInvitations([]);
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setInvitationsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  useEffect(() => {
    if (offerId !== '') {
      loadInvitations(offerId);
    } else {
      setInvitations([]);
    }
  }, [offerId, loadInvitations]);

  const toggleSelect = (userId: number) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const sendInvites = async () => {
    if (offerId === '' || selectedIds.length === 0) {
      showToast('warning', 'Required', 'Select an opening and at least one candidate');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`/api/admin/offers/${offerId}/invitations`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedIds,
          message: inviteMessage.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to invite');
      }
      setInvitations(data.invitations ?? []);
      setSelectedIds([]);
      showToast('success', 'Invitations sent', data.message);
      onInvited?.();
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedOffer = openOffers.find((o) => o.id === offerId);

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Search registered agents, review profiles, and invite them to an opening. Invite-only
        postings are visible only to invited users. Declined invitations disappear from this list.
      </Typography>

      <Stack spacing={2} sx={{ mb: 3 }}>
        <TextField
          select
          label="Job opening"
          size="small"
          fullWidth
          value={offerId === '' ? '' : String(offerId)}
          onChange={(e) => {
            const v = e.target.value;
            setOfferId(v ? Number(v) : '');
            setSelectedIds([]);
          }}
          helperText={
            openOffers.length === 0
              ? 'Create an opening first (Recruitment tab), then invite candidates.'
              : 'Invitations can be sent before or after other candidates apply.'
          }
        >
          {openOffers.map((o) => (
            <MenuItem key={o.id} value={String(o.id)}>
              {o.jobTitle} — {o.establishment} ({o.period})
              {o.visibility === 'invite_only' ? ' · Invite only' : ''}
            </MenuItem>
          ))}
        </TextField>

        {selectedOffer && (
          <Alert severity="info">
            Visibility:{' '}
            <strong>
              {selectedOffer.visibility === 'invite_only' ? 'Invite only' : 'Public'}
            </strong>
            {selectedOffer.visibility === 'invite_only'
              ? ' — only invited users see this opening.'
              : ' — anyone can apply; invitations add targeted candidates.'}
          </Alert>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Search name, email, phone, training..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadCandidates()}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          size="small"
          label="Training filter"
          value={trainingFilter}
          onChange={(e) => setTrainingFilter(e.target.value)}
          sx={{ minWidth: 180 }}
        />
        <Button variant="outlined" onClick={loadCandidates} disabled={candidatesLoading}>
          Search
        </Button>
      </Stack>

      <TextField
        label="Invitation message (optional)"
        size="small"
        fullWidth
        multiline
        minRows={2}
        value={inviteMessage}
        onChange={(e) => setInviteMessage(e.target.value)}
        sx={{ mb: 2 }}
      />

      {candidatesLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer sx={{ mb: 3, maxHeight: 320 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" />
                <TableCell>Candidate</TableCell>
                <TableCell>Training</TableCell>
                <TableCell>Contact</TableCell>
                <TableCell align="center">Profile</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {candidates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No matching active users.
                  </TableCell>
                </TableRow>
              ) : (
                candidates.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedIds.includes(user.id)}
                        onChange={() => toggleSelect(user.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AgentAvatar user={user} size={32} />
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {displayAgentName(user)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {user.username}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{user.profile?.trainingName ?? '—'}</TableCell>
                    <TableCell sx={{ fontSize: '0.8rem' }}>
                      {user.profile?.email ?? '—'}
                      <br />
                      {user.profile?.phone ?? '—'}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View profile">
                        <IconButton size="small" onClick={() => setProfileUser(user)}>
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Button
        variant="contained"
        startIcon={<SendIcon />}
        disabled={submitting || offerId === '' || selectedIds.length === 0}
        onClick={sendInvites}
        sx={{ mb: 4 }}
      >
        Send invitation to {selectedIds.length || 0} selected
      </Button>

      <Typography variant="subtitle2" fontWeight={600} gutterBottom>
        Active invitations for this opening
      </Typography>
      {offerId === '' ? (
        <Typography color="text.secondary" variant="body2">
          Select a job opening to see pending and accepted invitations.
        </Typography>
      ) : invitationsLoading ? (
        <CircularProgress size={24} />
      ) : invitations.length === 0 ? (
        <Typography color="text.secondary" variant="body2">
          No pending or accepted invitations yet.
        </Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Candidate</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Bid</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invitations.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>
                    {inv.displayName}{' '}
                    <Typography component="span" variant="caption" color="text.secondary">
                      ({inv.username})
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={inv.status}
                      size="small"
                      color={inv.status === 'accepted' ? 'success' : 'warning'}
                      sx={{ textTransform: 'capitalize' }}
                    />
                  </TableCell>
                  <TableCell>{inv.bidId ? `Bid #${inv.bidId}` : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <AgentProfileDetailDialog
        user={profileUser}
        open={Boolean(profileUser)}
        onClose={() => setProfileUser(null)}
      />
    </Box>
  );
}
