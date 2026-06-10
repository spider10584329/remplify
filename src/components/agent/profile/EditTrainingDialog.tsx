'use client';

import { useEffect, useState } from 'react';
import { readFileAsBase64 } from '@/lib/file-encoding';
import type { StoredFilePayload } from '@/lib/agent-profile-types';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import InputAdornment from '@mui/material/InputAdornment';
import CloseIcon from '@mui/icons-material/Close';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const DIPLOMA_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'grey.50',
    borderRadius: 1.5,
    '& fieldset': { borderColor: 'grey.300' },
    '&:hover fieldset': { borderColor: 'grey.400' },
    '&.Mui-focused fieldset': { borderColor: 'info.main' },
  },
};

export interface TrainingDetails {
  trainingName: string;
  hasDegree: boolean;
  diplomaFileName: string | null;
  diplomaFile?: StoredFilePayload | null;
}

export function getTrainingCourseCount(details: TrainingDetails) {
  return details.trainingName.trim() ? 1 : 0;
}

export function isTrainingComplete(details: TrainingDetails) {
  const name = details.trainingName.trim();
  if (!name) {
    return false;
  }
  if (details.hasDegree) {
    return Boolean(details.diplomaFileName);
  }
  return true;
}

interface EditTrainingDialogProps {
  open: boolean;
  initialDetails: TrainingDetails;
  onClose: () => void;
  onSave: (details: TrainingDetails) => void | Promise<void>;
}

export function EditTrainingDialog({
  open,
  initialDetails,
  onClose,
  onSave,
}: EditTrainingDialogProps) {
  const [details, setDetails] = useState<TrainingDetails>(initialDetails);

  useEffect(() => {
    if (open) {
      setDetails(initialDetails);
    }
  }, [open, initialDetails]);

  const handleDiplomaSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (!isPdf && !isImage) {
      window.alert('Please select a PDF, JPG, or PNG file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      window.alert('File size must not exceed 10 MB.');
      return;
    }

    try {
      const base64 = await readFileAsBase64(file);
      setDetails((prev) => ({
        ...prev,
        diplomaFileName: file.name,
        diplomaFile: { fileName: file.name, mimeType: file.type || 'application/octet-stream', base64 },
      }));
    } catch {
      window.alert('Failed to read the selected file.');
    }
  };

  const handleSave = async () => {
    await onSave({
      trainingName: details.trainingName.trim(),
      hasDegree: details.hasDegree,
      diplomaFileName: details.hasDegree ? details.diplomaFileName : null,
      diplomaFile: details.hasDegree ? details.diplomaFile : null,
    });
    onClose();
  };

  const setHasDegree = (hasDegree: boolean) => {
    setDetails((prev) => ({
      ...prev,
      hasDegree,
      diplomaFileName: hasDegree ? prev.diplomaFileName : null,
    }));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: { borderRadius: 2 },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pr: 1,
          fontWeight: 700,
          color: 'primary.main',
        }}
      >
        Change my training
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 0 }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography
              variant="caption"
              fontWeight={700}
              color="text.secondary"
              sx={{ mb: 0.75, display: 'block', letterSpacing: '0.02em' }}
            >
              Training
            </Typography>
            <TextField
              fullWidth
              size="small"
              value={details.trainingName}
              onChange={(e) =>
                setDetails((prev) => ({ ...prev, trainingName: e.target.value }))
              }
              placeholder="Enter your training"
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SchoolOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <Stack direction="row" spacing={0}>
            <Button
              fullWidth
              onClick={() => setHasDegree(true)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px 0 0 8px',
                py: 1.25,
                bgcolor: details.hasDegree ? 'primary.main' : 'background.paper',
                color: details.hasDegree ? 'primary.contrastText' : 'text.primary',
                border: '1px solid',
                borderColor: details.hasDegree ? 'primary.main' : 'grey.300',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: details.hasDegree ? 'primary.dark' : 'grey.50',
                  boxShadow: 'none',
                },
              }}
            >
              I have a degree
            </Button>
            <Button
              fullWidth
              onClick={() => setHasDegree(false)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '0 8px 8px 0',
                py: 1.25,
                bgcolor: !details.hasDegree ? 'primary.main' : 'background.paper',
                color: !details.hasDegree ? 'primary.contrastText' : 'text.primary',
                border: '1px solid',
                borderColor: !details.hasDegree ? 'primary.main' : 'grey.300',
                borderLeft: details.hasDegree ? '1px solid' : '1px solid',
                ml: '-1px',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: !details.hasDegree ? 'primary.dark' : 'grey.50',
                  boxShadow: 'none',
                },
              }}
            >
              I don&apos;t have a degree
            </Button>
          </Stack>

          {details.hasDegree && (
            <Box>
              <input
                id="training-diploma-file"
                type="file"
                accept={DIPLOMA_ACCEPT}
                hidden
                onChange={handleDiplomaSelect}
              />
              <Button
                component="label"
                htmlFor="training-diploma-file"
                fullWidth
                variant="outlined"
                sx={{
                  py: 4,
                  borderRadius: 2,
                  borderStyle: 'dashed',
                  borderWidth: 2,
                  borderColor: 'info.light',
                  bgcolor: 'rgba(25, 118, 210, 0.06)',
                  color: 'info.main',
                  textTransform: 'none',
                  flexDirection: 'column',
                  gap: 1,
                  '&:hover': {
                    borderStyle: 'dashed',
                    borderWidth: 2,
                    bgcolor: 'rgba(25, 118, 210, 0.1)',
                    borderColor: 'info.main',
                  },
                }}
              >
                <CreateNewFolderOutlinedIcon sx={{ fontSize: 36, color: 'info.main', opacity: 0.7 }} />
                <Typography
                  variant="body2"
                  fontWeight={600}
                  color="info.main"
                  sx={{ letterSpacing: '0.04em' }}
                >
                  {details.diplomaFileName ?? 'SELECT A FILE'}
                </Typography>
              </Button>
            </Box>
          )}

          <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ lineHeight: 1.6 }}>
            Your diploma will be made available to the institutions to which you are applying in order
            to form part of your CV.
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', gap: 2, pb: 3, px: 3 }}>
        <Button
          variant="outlined"
          onClick={onClose}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            px: 4,
            minWidth: 120,
            borderColor: 'grey.400',
            color: 'text.primary',
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            px: 4,
            minWidth: 120,
            bgcolor: 'info.main',
            boxShadow: 'none',
            '&:hover': { bgcolor: 'info.dark', boxShadow: 'none' },
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
