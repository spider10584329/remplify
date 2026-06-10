'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CircularProgress from '@mui/material/CircularProgress';
import { JobSearchCard } from '@/components/agent/JobSearchCard';
import { useAgentProfile } from '@/contexts/AgentProfileContext';
import {
  getProfileAlertCount,
  isAgentRegistrationComplete,
} from '@/lib/agent-profile-completion';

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

function StatBlock({
  icon,
  value,
  label,
  iconBg,
  iconColor,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <Stack direction="row" alignItems="center" spacing={2}>
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: iconBg,
          color: iconColor,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="h4" fontWeight={700} lineHeight={1.1}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Box>
    </Stack>
  );
}

function WelcomeCard({ children, sx }: { children: React.ReactNode; sx?: object }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        ...sx,
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>{children}</CardContent>
    </Card>
  );
}

export default function AgentPage() {
  const [missionsTab, setMissionsTab] = useState<'upcoming' | 'applications'>('upcoming');
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [pendingMissionCount, setPendingMissionCount] = useState(0);
  const { profile, loading: profileLoading } = useAgentProfile();

  useEffect(() => {
    fetch('/api/agent/missions', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setUpcomingCount(data.missions.length);
          setPendingMissionCount(
            data.missions.filter((m: { status: string }) => m.status === 'pending').length
          );
        }
      })
      .catch(() => undefined);
  }, []);

  const alertCount = useMemo(
    () => (profileLoading ? 0 : getProfileAlertCount(profile)),
    [profileLoading, profile]
  );
  const registrationComplete = useMemo(
    () => !profileLoading && isAgentRegistrationComplete(profile),
    [profileLoading, profile]
  );
  const alertLabel = alertCount === 1 ? 'alert to be resolved' : 'alerts to be resolved';

  return (
    <Box sx={{ mx: { xs: -1, sm: 0 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'baseline' }}
        spacing={{ xs: 1, sm: 2 }}
        sx={{ mb: 2 }}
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
          Welcome
        </Typography>
        <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
          Access an overview of my Remplify activity.
        </Typography>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'grey.300' }} />

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: {
            xs: '1fr',
            md: '1fr 1fr 1fr',
          },
          gridTemplateRows: {
            xs: 'auto',
            md: 'auto auto',
          },
          alignItems: 'stretch',
        }}
      >
        {/* Column 1 top — Job search (administrator offers via manager_id) */}
        <Box sx={{ gridColumn: { xs: '1', md: '1' }, gridRow: { xs: 'auto', md: '1' } }}>
          <JobSearchCard />
        </Box>

        {/* Column 1 bottom — Contracts */}
        <Box sx={{ gridColumn: { xs: '1', md: '1' }, gridRow: { xs: 'auto', md: '2' } }}>
          <WelcomeCard sx={{ height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
              Contracts to be signed
            </Typography>
            <StatBlock
              icon={<EditNoteOutlinedIcon />}
              value={0}
              label="on hold"
              iconBg="#ffedd5"
              iconColor="#ea580c"
            />
          </WelcomeCard>
        </Box>

        {/* Column 2 — Missions (full height) */}
        <Box
          sx={{
            gridColumn: { xs: '1', md: '2' },
            gridRow: { xs: 'auto', md: '1 / 3' },
            minHeight: { md: 0 },
          }}
        >
          <WelcomeCard
            sx={{
              height: '100%',
              '& .MuiCardContent-root': {
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              },
            }}
          >
              <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
                <CardLink href="/agent/schedule">See my schedule</CardLink>
              </Stack>
              <ToggleButtonGroup
                value={missionsTab}
                exclusive
                onChange={(_, value) => value && setMissionsTab(value)}
                fullWidth
                sx={{
                  mb: 3,
                  display: 'flex',
                  width: '100%',
                  gap: 1,
                  '& .MuiToggleButtonGroup-grouped': {
                    flex: 1,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    py: 1,
                    px: 1.5,
                    margin: 0,
                    borderRadius: '24px !important',
                    border: '1px solid',
                    borderColor: 'grey.300',
                    color: 'text.primary',
                    '&:not(:first-of-type)': {
                      marginLeft: 0,
                      borderLeft: '1px solid',
                      borderColor: 'grey.300',
                    },
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      borderColor: 'primary.main',
                      zIndex: 1,
                      '&:hover': {
                        bgcolor: 'primary.dark',
                        borderColor: 'primary.dark',
                      },
                    },
                    '&:hover': {
                      bgcolor: 'grey.50',
                    },
                  },
                }}
              >
                <ToggleButton value="upcoming">Upcoming missions ({upcomingCount})</ToggleButton>
                <ToggleButton value="applications">Applications (0)</ToggleButton>
              </ToggleButtonGroup>
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  minHeight: { xs: 200, md: 0 },
                  px: 2,
                }}
              >
                <Typography variant="body1" fontWeight={600} color="text.primary" gutterBottom>
                  {upcomingCount === 0
                    ? 'No missions scheduled.'
                    : `${upcomingCount} upcoming mission${upcomingCount === 1 ? '' : 's'}.`}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320, mb: 2 }}>
                  {pendingMissionCount > 0
                    ? `${pendingMissionCount} mission(s) await your confirmation on My schedule.`
                    : upcomingCount > 0
                      ? 'Open My schedule to view your weekly calendar.'
                      : 'As soon as you are selected for one or more missions, they will automatically appear here.'}
                </Typography>
                {(upcomingCount > 0 || pendingMissionCount > 0) && (
                  <CardLink href="/agent/schedule">Open My schedule</CardLink>
                )}
              </Box>
          </WelcomeCard>
        </Box>

        {/* Column 3 top — Personal profile */}
        <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '1' } }}>
          <WelcomeCard sx={{ height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              sx={{ mb: 2 }}
            >
              <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                Personal profile
              </Typography>
              <CardLink href="/agent/profile">View my profile</CardLink>
            </Stack>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Typography variant="body2" fontWeight={600}>
                Alert profile
              </Typography>
              <CardLink href="/agent/profile">View my alert</CardLink>
            </Stack>
            {profileLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                <CircularProgress size={28} />
              </Box>
            ) : (
              <StatBlock
                icon={
                  registrationComplete ? (
                    <CheckCircleOutlineIcon />
                  ) : (
                    <ReportProblemOutlinedIcon />
                  )
                }
                value={alertCount}
                label={alertLabel}
                iconBg={registrationComplete ? 'rgba(21, 117, 56, 0.1)' : '#ffedd5'}
                iconColor={registrationComplete ? 'success.main' : '#ea580c'}
              />
            )}
            {!profileLoading && !registrationComplete && (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  mt: 2.5,
                  pt: 2,
                  borderTop: '1px solid',
                  borderColor: 'grey.200',
                }}
              >
                <PersonOutlineOutlinedIcon sx={{ color: 'warning.main', fontSize: 22 }} />
                <Typography variant="body2" sx={{ color: 'warning.dark', fontWeight: 600 }}>
                  Your registration is incomplete.
                </Typography>
              </Stack>
            )}
          </WelcomeCard>
        </Box>

        {/* Column 3 bottom — Cancellation rate */}
        <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '2' } }}>
          <WelcomeCard sx={{ height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
              Cancellation rate
            </Typography>
            <Typography
              variant="h3"
              fontWeight={700}
              sx={{ color: 'success.main', lineHeight: 1, mb: 1.5 }}
            >
              0%
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
              Rate visible to institutions. A high rate is likely to decrease your chances of
              being selected.
            </Typography>
          </WelcomeCard>
        </Box>
      </Box>
    </Box>
  );
}
