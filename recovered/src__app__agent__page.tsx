'use client';

import { useState } from 'react';
import Link from 'next/link';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Slider from '@mui/material/Slider';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const DISTANCE_MARKS = [
  { value: 5, label: '5' },
  { value: 15, label: '15' },
  { value: 30, label: '30' },
  { value: 45, label: '45' },
  { value: 60, label: '60' },
  { value: 75, label: '75' },
  { value: 90, label: '90' },
  { value: 105, label: '105' },
  { value: 120, label: '120' },
  { value: 135, label: '135' },
  { value: 150, label: '150' },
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
  const [maxDistance, setMaxDistance] = useState(150);
  const [missionsTab, setMissionsTab] = useState<'upcoming' | 'applications'>('upcoming');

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

      <Grid container spacing={2.5}>
        {/* Left column */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={2.5}>
            <WelcomeCard>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
                sx={{ mb: 2 }}
              >
                <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                  Job search
                </Typography>
                <CardLink href="/agent/offers">See the missions</CardLink>
              </Stack>
              <StatBlock
                icon={<EventAvailableOutlinedIcon />}
                value={0}
                label="mission available"
                iconBg="#dbeafe"
                iconColor="#2563eb"
              />
              <Typography variant="body2" fontWeight={600} sx={{ mt: 3, mb: 1.5 }}>
                Maximum distance from the offers I receive:
              </Typography>
              <Slider
                value={maxDistance}
                onChange={(_, value) => setMaxDistance(value as number)}
                min={5}
                max={150}
                step={null}
                marks={DISTANCE_MARKS}
                valueLabelDisplay="auto"
                valueLabelFormat={(v) => `${v} km`}
                sx={{
                  mt: 1,
                  color: 'primary.main',
                  '& .MuiSlider-markLabel': { fontSize: '0.7rem' },
                  '& .MuiSlider-valueLabel': { bgcolor: 'primary.main' },
                }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                {maxDistance} km
              </Typography>
            </WelcomeCard>

            <WelcomeCard>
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
          </Stack>
        </Grid>

        {/* Center column */}
        <Grid item xs={12} lg={4}>
          <WelcomeCard sx={{ height: '100%' }}>
            <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
              <CardLink href="/agent/schedule">See my schedule</CardLink>
            </Stack>
            <ToggleButtonGroup
              value={missionsTab}
              exclusive
              onChange={(_, value) => value && setMissionsTab(value)}
              fullWidth
              sx={{ mb: 3 }}
            >
              <ToggleButton
                value="upcoming"
                sx={{
                  flex: 1,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  borderRadius: '24px !important',
                  border: '1px solid',
                  borderColor: 'grey.300',
                  py: 1,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                }}
              >
                Upcoming missions (0)
              </ToggleButton>
              <ToggleButton
                value="applications"
                sx={{
                  flex: 1,
                  textTransform: 'none',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  borderRadius: '24px !important',
                  border: '1px solid',
                  borderColor: 'grey.300',
                  py: 1,
                  ml: 1,
                  '&.Mui-selected': {
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': { bgcolor: 'primary.dark' },
                  },
                }}
              >
                Applications (0)
              </ToggleButton>
            </ToggleButtonGroup>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                minHeight: 280,
                px: 2,
              }}
            >
              <Typography variant="body1" fontWeight={600} color="text.primary" gutterBottom>
                No missions scheduled.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320 }}>
                As soon as you are selected for one or more missions, they will automatically
                appear here.
              </Typography>
            </Box>
          </WelcomeCard>
        </Grid>

        {/* Right column */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={2.5}>
            <WelcomeCard>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
                sx={{ mb: 2 }}
              >
                <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                  Personal profile
                </Typography>
                <CardLink href="/agent">View my profile</CardLink>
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
                <CardLink href="/agent">View my alert</CardLink>
              </Stack>
              <StatBlock
                icon={<ReportProblemOutlinedIcon />}
                value={1}
                label="alert to be resolved"
                iconBg="#ffedd5"
                iconColor="#ea580c"
              />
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
            </WelcomeCard>

            <WelcomeCard>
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
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
