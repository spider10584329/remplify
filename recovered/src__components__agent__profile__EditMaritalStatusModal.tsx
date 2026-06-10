'use client';

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ProfileSectionDialog } from './ProfileSectionDialog';
import type { AgentProfileData } from '@/lib/agent-profile';

interface EditMaritalStatusModalProps {
  open: boolean;
  profile: AgentProfileData;
  onClose: () => void;
  onSave: (data: {
    dateOfBirth: string;
    placeOfBirth: string;
    socialSecurityNumber: string;
  }) => Promise<void>;
}

export function EditMaritalStatusModal({
  open,
  profile,
  onClose,
  onSave,
}: EditMaritalStatusModalProps) {
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [placeOfBirth, setPlaceOfBirth] = useState('');
  const [socialSecurityNumber, setSocialSecurityNumber] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDateOfBirth(profile.dateOfBirth ?? '');
      setPlaceOfBirth(profile.placeOfBirth ?? '');
      setSocialSecurityNumber(profile.socialSecurityNumber ?? '');
    }
  }, [open, profile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        dateOfBirth: dateOfBirth.trim(),
        placeOfBirth: placeOfBirth.trim(),
        socialSecurityNumber: socialSecurityNumber.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfileSectionDialog
      open={open}
      title="Edit my marital status"
      onClose={onClose}
      onSave={handleSave}
      saving={saving}
    >
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
            Date of birth *
          </Typography>
          <TextField
            fullWidth
            size="small"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
          />
        </Box>
        <Box>
          <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
            Place of birth *
          </Typography>
          <TextField
            fullWidth
            size="small"
            value={placeOfBirth}
            onChange={(e) => setPlaceOfBirth(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
          />
        </Box>
        <Box>
          <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mb: 0.5 }}>
            Social security number *
          </Typography>
          <TextField
            fullWidth
            size="small"
            value={socialSecurityNumber}
            onChange={(e) => setSocialSecurityNumber(e.target.value)}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
          />
        </Box>
      </Stack>
    </ProfileSectionDialog>
  );
}
