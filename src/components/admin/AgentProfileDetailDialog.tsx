'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import CloseIcon from '@mui/icons-material/Close';
import { ATTACHMENT_CATEGORIES, type AttachmentCategory } from '@/lib/agent-profile-types';
import type { AgentListItem, AgentProfileSummary } from '@/lib/admin-users-service';

export type { AgentListItem };

function cell(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : '—';
}

export function displayAgentName(user: AgentListItem) {
  const first = user.profile?.firstName?.trim();
  const last = user.profile?.lastName?.trim();
  if (first || last) {
    return [first, last].filter(Boolean).join(' ');
  }
  return '—';
}

function initials(user: AgentListItem) {
  const first = user.profile?.firstName?.trim();
  const last = user.profile?.lastName?.trim();
  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }
  if (first) {
    return first.slice(0, 2).toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function formatMailing(profile: AgentProfileSummary | null) {
  if (!profile) {
    return '—';
  }
  const parts = [
    [profile.mailing.number, profile.mailing.street].filter(Boolean).join(' '),
    profile.mailing.postalCode,
    profile.mailing.city,
    profile.mailing.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

function formatSituation(situation: string | null | undefined) {
  if (!situation?.trim()) {
    return '—';
  }
  if (situation === 'temporary_worker') {
    return 'Temporary worker';
  }
  return situation.replace(/_/g, ' ');
}

export function AgentAvatar({ user, size = 40 }: { user: AgentListItem; size?: number }) {
  const [failed, setFailed] = useState(false);
  const showImage = user.profile?.hasAvatar && !failed;

  return (
    <Avatar
      src={showImage ? `/api/admin/users/${user.id}/avatar` : undefined}
      alt={displayAgentName(user)}
      slotProps={{
        img: {
          onError: () => setFailed(true),
        },
      }}
      sx={{
        width: size,
        height: size,
        bgcolor: 'primary.light',
        color: 'primary.contrastText',
      }}
    >
      {initials(user)}
    </Avatar>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ py: 1 }}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {label}
      </Typography>
      <Typography variant="body2" component="div">
        {value}
      </Typography>
    </Box>
  );
}

function DocumentAttachmentPreview({
  userId,
  category,
  fileName,
  label,
}: {
  userId: number;
  category: AttachmentCategory;
  fileName: string | null | undefined;
  label: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!fileName?.trim()) {
    return <DetailRow label={label} value="—" />;
  }

  const url = `/api/admin/users/${userId}/attachments/${category}`;
  const isPdf = fileName.toLowerCase().endsWith('.pdf');

  return (
    <Box sx={{ py: 1 }}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {label}
      </Typography>
      {isPdf ? (
        <Box
          component="iframe"
          src={url}
          title={fileName}
          sx={{
            width: '100%',
            height: 220,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            bgcolor: 'grey.50',
          }}
        />
      ) : failed ? (
        <Typography variant="body2" color="text.secondary">
          Unable to load preview
        </Typography>
      ) : (
        <Box
          component="img"
          src={url}
          alt={fileName}
          onError={() => setFailed(true)}
          sx={{
            display: 'block',
            width: '100%',
            maxHeight: 240,
            objectFit: 'contain',
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'grey.100',
          }}
        />
      )}
    </Box>
  );
}

export type AgentProfileDetailActions = {
  onShortlist?: () => void;
  onReject?: () => void;
  onSelect?: () => void;
  bidStatus?: string;
  offerOpen?: boolean;
};

export function AgentProfileDetailDialog({
  user,
  open,
  onClose,
  actions,
}: {
  user: AgentListItem | null;
  open: boolean;
  onClose: () => void;
  actions?: AgentProfileDetailActions;
}) {
  if (!user) {
    return null;
  }

  const p = user.profile;
  const showActions =
    actions?.offerOpen &&
    actions.bidStatus !== 'selected' &&
    (actions.onShortlist || actions.onReject || actions.onSelect);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', pr: 1 }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <AgentAvatar user={user} size={56} />
          <Box>
            <Typography variant="h6" fontWeight={600}>
              {displayAgentName(user)}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {user.username}
            </Typography>
            <Chip
              label={user.status === 'active' ? 'Active' : 'Pending approval'}
              size="small"
              color={user.status === 'active' ? 'success' : 'warning'}
              sx={{ mt: 0.5 }}
            />
          </Box>
        </Stack>
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
          Contact
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow label="Email" value={cell(p?.email)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow label="Phone" value={cell(p?.phone)} />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
          Mailing address
        </Typography>
        <DetailRow label="Address" value={formatMailing(p)} />

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
          Bank information
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <DetailRow
              label="IBAN"
              value={
                <Box component="span" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  {cell(p?.bank.iban)}
                </Box>
              }
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow
              label="BIC"
              value={
                <Box component="span" sx={{ fontFamily: 'monospace' }}>
                  {cell(p?.bank.bic)}
                </Box>
              }
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
          Professional
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow label="Situation" value={formatSituation(p?.situation ?? null)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow label="Training" value={cell(p?.trainingName)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DetailRow
              label="Degree"
              value={p?.hasDegree == null ? '—' : p.hasDegree ? 'Yes' : 'No'}
            />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
          Documents
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DocumentAttachmentPreview
              userId={user.id}
              category={ATTACHMENT_CATEGORIES.IDENTITY_FRONT}
              fileName={p?.identity.frontFileName}
              label="Identity (front)"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DocumentAttachmentPreview
              userId={user.id}
              category={ATTACHMENT_CATEGORIES.IDENTITY_BACK}
              fileName={p?.identity.backFileName}
              label="Identity (back)"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <DocumentAttachmentPreview
              userId={user.id}
              category={ATTACHMENT_CATEGORIES.TRAINING_DIPLOMA}
              fileName={p?.trainingDiplomaFileName}
              label="Training diploma"
            />
          </Grid>
        </Grid>
      </DialogContent>
      {showActions && (
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          {actions.onReject && (
            <Button color="error" onClick={actions.onReject}>
              Reject
            </Button>
          )}
          {actions.onShortlist && (
            <Button color="success" variant="outlined" onClick={actions.onShortlist}>
              Shortlist
            </Button>
          )}
          {actions.onSelect && (
            <Button color="primary" variant="contained" onClick={actions.onSelect}>
              Select as final candidate
            </Button>
          )}
        </DialogActions>
      )}
    </Dialog>
  );
}
