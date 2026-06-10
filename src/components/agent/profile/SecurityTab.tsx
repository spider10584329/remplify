'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { ProfileCard } from './shared';

export function SecurityTab() {
  return (
    <Stack spacing={2.5} sx={{ maxWidth: 480 }}>
      <ProfileCard title="Password update" showEdit={false}>
        <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ mb: 2 }}>
          To update your password, click the button below.
        </Typography>
        <Button
          variant="contained"
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: 'primary.main',
            borderRadius: 2,
            px: 3,
            boxShadow: 'none',
            '&:hover': { bgcolor: 'primary.dark', boxShadow: 'none' },
          }}
        >
          Change your password
        </Button>
      </ProfileCard>

      <ProfileCard title="Account deletion" showEdit={false}>
        <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ mb: 2 }}>
          If you wish to permanently delete your Remplify account, click the button below. Please note
          that this action is irreversible.
        </Typography>
        <Button
          variant="contained"
          startIcon={<DeleteOutlineIcon />}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: 'error.main',
            borderRadius: 2,
            px: 3,
            boxShadow: 'none',
            '&:hover': { bgcolor: 'error.dark', boxShadow: 'none' },
          }}
        >
          Delete my account
        </Button>
      </ProfileCard>
    </Stack>
  );
}
