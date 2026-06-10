'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';

/** Job offer scoped to the agent's administrator (`users.manager_id` at registration). */
export interface AdminJobOffer {
  id: number;
  period: string;
  establishment: string;
  service: string;
  jobTitle: string;
  isUrgent?: boolean;
}

/**
 * Placeholder data for UI only — will be loaded by manager_id via API.
 * Each subscriber only sees offers posted by their registered administrator.
 */
const PLACEHOLDER_ADMIN_JOBS: AdminJobOffer[] = [
  {
    id: 1,
    period: '12 Jun – 18 Jun 2026',
    establishment: 'Clinique Saint-Jean',
    service: 'Emergency',
    jobTitle: 'Registered nurse',
    isUrgent: true,
  },
  {
    id: 2,
    period: '20 Jun – 27 Jun 2026',
    establishment: 'Hôpital Central',
    service: 'Surgery',
    jobTitle: 'Care assistant',
  },
  {
    id: 3,
    period: '01 Jul – 15 Jul 2026',
    establishment: 'Centre Médical Nord',
    service: 'Pediatrics',
    jobTitle: 'Registered nurse',
  },
];

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Typography
      component={Link}
      href={href}
      variant="body2"
      sx={{
        color: 'info.main',
        textDecoration: 'none',
        fontWeight: 500,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.25,
        '&:hover': { textDecoration: 'underline' },
      }}
    >
      {children}
      <ChevronRightIcon sx={{ fontSize: 18 }} />
    </Typography>
  );
}

function JobDetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Box sx={{ color: 'text.secondary', mt: 0.15, flexShrink: 0 }}>{icon}</Box>
      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.45 }}>
        <Box component="span" fontWeight={600} color="text.primary">
          {label}:
        </Box>{' '}
        {value}
      </Typography>
    </Stack>
  );
}

function JobOfferPreview({ offer }: { offer: AdminJobOffer }) {
  return (
    <Box
      component={Link}
      href={`/agent/offers?job=${offer.id}`}
      sx={{
        display: 'block',
        p: 1.75,
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: 'grey.200',
        bgcolor: 'grey.50',
        textDecoration: 'none',
        color: 'inherit',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        '&:hover': {
          borderColor: 'info.light',
          boxShadow: '0 1px 4px rgba(37, 99, 235, 0.08)',
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Typography variant="subtitle2" fontWeight={700} color="primary.main">
          {offer.jobTitle}
        </Typography>
        {offer.isUrgent && (
          <Chip
            label="Urgent"
            size="small"
            sx={{
              height: 22,
              fontSize: '0.7rem',
              fontWeight: 700,
              bgcolor: 'rgba(245, 158, 11, 0.12)',
              color: 'warning.dark',
              border: '1px solid',
              borderColor: 'warning.light',
            }}
          />
        )}
      </Stack>
      <Stack spacing={0.75}>
        <JobDetailRow
          icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 16 }} />}
          label="Period"
          value={offer.period}
        />
        <JobDetailRow
          icon={<BusinessOutlinedIcon sx={{ fontSize: 16 }} />}
          label="Establishment"
          value={offer.establishment}
        />
        <JobDetailRow
          icon={<AccountTreeOutlinedIcon sx={{ fontSize: 16 }} />}
          label="Service"
          value={offer.service}
        />
      </Stack>
    </Box>
  );
}

interface JobSearchCardProps {
  jobs?: AdminJobOffer[];
}

export function JobSearchCard({ jobs: jobsProp }: JobSearchCardProps) {
  const [jobs, setJobs] = useState<AdminJobOffer[]>(jobsProp ?? []);
  const [loading, setLoading] = useState(!jobsProp);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/agent/offers', { credentials: 'include' });
      const data = await response.json();
      if (response.ok && data.success) {
        setJobs(data.offers);
      }
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (jobsProp) {
      setJobs(jobsProp);
      setLoading(false);
      return;
    }
    loadJobs();
  }, [jobsProp, loadJobs]);

  const jobCount = jobs.length;
  const countLabel = jobCount === 1 ? 'mission available' : 'missions available';

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        height: '100%',
      }}
    >
      <CardContent
        sx={{
          p: 2.5,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          '&:last-child': { pb: 2.5 },
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main">
              Job search
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: 'block' }}>
              Offers posted by your administrator
            </Typography>
          </Box>
          <CardLink href="/agent/offers">See the missions</CardLink>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: '#dbeafe',
              color: '#2563eb',
              flexShrink: 0,
            }}
          >
            <EventAvailableOutlinedIcon />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight={700} lineHeight={1.1}>
              {jobCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {countLabel}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        {loading ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
            Loading offers…
          </Typography>
        ) : jobCount === 0 ? (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              py: 3,
              px: 1,
            }}
          >
            <PersonOutlineOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" fontWeight={600} color="text.primary" gutterBottom>
              No missions from your administrator yet.
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 260 }}>
              When your institution publishes new offers, they will appear here automatically.
            </Typography>
          </Box>
        ) : (
          <Stack
            spacing={1.5}
            sx={{
              flex: 1,
              minHeight: 0,
              maxHeight: { xs: 'none', md: 320 },
              overflowY: 'auto',
              pr: 0.5,
            }}
          >
            {jobs.map((offer) => (
              <JobOfferPreview key={offer.id} offer={offer} />
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
