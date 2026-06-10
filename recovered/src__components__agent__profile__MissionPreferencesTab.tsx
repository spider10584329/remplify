'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Slider from '@mui/material/Slider';
import Chip from '@mui/material/Chip';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import { ProfileCard } from './shared';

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

const FAVORITE_ESTABLISHMENTS = [
  { name: 'Psychiatric Emergency Department, Narbonne', distance: '15.7 km' },
  { name: 'Narbonne Medical and Psychological Center', distance: '15.8 km' },
  { name: 'Mobile Psychiatry Team for Vulnerable Populations, Narbonne', distance: '16.0 km' },
  { name: 'Lézignan Day Hospital', distance: '16.6 km' },
];

export function MissionPreferencesTab() {
  const [maxDistance, setMaxDistance] = useState(5);

  return (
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
          md: '1fr 1fr',
        },
        alignItems: 'stretch',
      }}
    >
      {/* Column 1 — Specialties (full height) */}
      <Box
        sx={{
          gridColumn: { xs: '1', md: '1' },
          gridRow: { xs: 'auto', md: '1 / 3' },
        }}
      >
        <ProfileCard title="Specialties" status="incomplete" sx={{ height: '100%' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose the specialties for which you would like to receive mission offers.
          </Typography>
          <Typography variant="body2" color="text.secondary" fontStyle="italic">
            147 additional specialties are available on Remplify.
          </Typography>
        </ProfileCard>
      </Box>

      {/* Column 2 top — Positions */}
      <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '1' } }}>
        <ProfileCard title="Positions" status="incomplete" sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <PersonOutlineOutlinedIcon color="action" sx={{ mt: 0.25 }} />
            <Box>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                Positions for which I would like to receive offers:
              </Typography>
              <Typography variant="body2" color="text.secondary" fontStyle="italic">
                112 additional positions are available on Remplify.
              </Typography>
            </Box>
          </Stack>
        </ProfileCard>
      </Box>

      {/* Column 3 — Favorite establishments (full height) */}
      <Box
        sx={{
          gridColumn: { xs: '1', md: '3' },
          gridRow: { xs: 'auto', md: '1 / 3' },
        }}
      >
        <ProfileCard title="Favorite establishments" status="completed" sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2 }}>
            <BusinessOutlinedIcon color="action" sx={{ mt: 0.25 }} />
            <Typography variant="body2" fontWeight={600}>
              Institutions whose offers I want to access:
            </Typography>
          </Stack>
          <Box
            sx={{
              flex: 1,
              maxHeight: { xs: 280, md: 'none' },
              overflowY: 'auto',
              pr: 0.5,
            }}
          >
            <Stack spacing={1.5}>
              {FAVORITE_ESTABLISHMENTS.map((item) => (
                <Stack
                  key={item.name}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  spacing={1}
                >
                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                    {item.name} — {item.distance}
                  </Typography>
                  <Chip
                    label="External"
                    size="small"
                    sx={{
                      bgcolor: 'info.main',
                      color: '#fff',
                      fontWeight: 600,
                      fontSize: '0.7rem',
                      height: 22,
                      flexShrink: 0,
                    }}
                  />
                </Stack>
              ))}
            </Stack>
          </Box>
        </ProfileCard>
      </Box>

      {/* Column 2 bottom — Scope of search */}
      <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '2' } }}>
        <ProfileCard title="Scope of search" status="completed" showEdit={false} sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2 }}>
            <PlaceOutlinedIcon color="action" sx={{ mt: 0.25 }} />
            <Typography variant="body2" fontWeight={600}>
              Maximum distance from the offers I receive:
            </Typography>
          </Stack>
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
              color: 'primary.main',
              '& .MuiSlider-markLabel': { fontSize: '0.65rem' },
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            {maxDistance} km. Updating your search radius changes the list of establishments that are
            accessible to you.
          </Typography>
        </ProfileCard>
      </Box>
    </Box>
  );
}
