'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { ProfileCard } from './shared';
import {
  EditTrainingDialog,
  getTrainingCourseCount,
  isTrainingComplete,
} from './EditTrainingDialog';
import { useAgentProfile } from '@/contexts/AgentProfileContext';

export function ProfessionalInformationTab() {
  const { profile, loading, saving, saveProfile } = useAgentProfile();
  const [editTrainingOpen, setEditTrainingOpen] = useState(false);

  const trainingCourseCount = getTrainingCourseCount(profile.training);
  const trainingComplete = isTrainingComplete(profile.training);

  const handleSaveTraining = async (training: typeof profile.training) => {
    await saveProfile({
      training: {
        trainingName: training.trainingName,
        hasDegree: training.hasDegree,
        diplomaFileName: training.diplomaFileName,
        diplomaFile: training.diplomaFile ?? undefined,
      },
    });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        gridTemplateColumns: {
          xs: '1fr',
          md: 'minmax(280px, 1fr) 1fr',
        },
        alignItems: 'stretch',
        opacity: saving ? 0.7 : 1,
        pointerEvents: saving ? 'none' : 'auto',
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

      <ProfileCard
        title="Training"
        status={trainingComplete ? 'completed' : 'incomplete'}
        sx={{ height: '100%' }}
        onEditClick={() => setEditTrainingOpen(true)}
      >
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <SchoolOutlinedIcon color="action" sx={{ mt: 0.25 }} />
          <Typography variant="body2" color="text.secondary" fontStyle="italic">
            Training: {trainingCourseCount} course{trainingCourseCount === 1 ? '' : 's'} registered at
            the moment
          </Typography>
        </Stack>
      </ProfileCard>

      <EditTrainingDialog
        open={editTrainingOpen}
        initialDetails={profile.training}
        onClose={() => setEditTrainingOpen(false)}
        onSave={handleSaveTraining}
      />
    </Box>
  );
}
