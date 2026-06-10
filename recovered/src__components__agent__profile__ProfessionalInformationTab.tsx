'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import AddIcon from '@mui/icons-material/Add';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { ProfileCard } from './shared';

export function ProfessionalInformationTab() {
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
      {/* Column 1 — Situation (full height) */}
      <Box
        sx={{
          gridColumn: { xs: '1', md: '1' },
          gridRow: { xs: 'auto', md: '1 / 3' },
        }}
      >
        <ProfileCard title="Situation" showEdit={false} sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <PersonOutlineIcon color="action" />
            <Typography variant="body2" fontWeight={500}>
              I am a temporary worker
            </Typography>
          </Stack>
        </ProfileCard>
      </Box>

      {/* Column 2 top — Training */}
      <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '1' } }}>
        <ProfileCard title="Training" status="incomplete" sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <SchoolOutlinedIcon color="action" sx={{ mt: 0.25 }} />
            <Typography variant="body2" color="text.secondary" fontStyle="italic">
              Training: 0 courses registered at the moment
            </Typography>
          </Stack>
        </ProfileCard>
      </Box>

      {/* Column 3 — Experience (top row only) */}
      <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '1' } }}>
        <ProfileCard title="Experience" status="optional" showEdit={false} sx={{ height: '100%' }}>
          <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 80, height: '100%' }}>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderColor: 'info.main',
                color: 'info.main',
                borderRadius: 2,
                '&:hover': { borderColor: 'info.dark', bgcolor: 'rgba(59, 130, 246, 0.04)' },
              }}
            >
              Add an experience
            </Button>
          </Stack>
        </ProfileCard>
      </Box>

      {/* Column 2 bottom — Right to exercise */}
      <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '2' } }}>
        <ProfileCard title="Right to exercise" status="optional" sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <BadgeOutlinedIcon color="action" />
            <Typography variant="body2" color="text.secondary">
              <Box component="span" fontWeight={600} color="text.primary">
                RPPS number:
              </Box>{' '}
              Not specified
            </Typography>
          </Stack>
        </ProfileCard>
      </Box>
    </Box>
  );
}
