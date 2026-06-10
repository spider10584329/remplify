'use client';

import { useEffect, useState } from 'react';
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
import Box from '@mui/material/Box';
import CloseIcon from '@mui/icons-material/Close';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ClearIcon from '@mui/icons-material/Clear';

export interface ContactFormValues {
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
}

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'grey.50',
    borderRadius: 1.5,
    '& fieldset': { borderColor: 'grey.300' },
    '&:hover fieldset': { borderColor: 'grey.400' },
    '&.Mui-focused fieldset': { borderColor: 'info.main' },
  },
};

function FieldLabel({
  label,
  required,
  help,
}: {
  label: string;
  required?: boolean;
  help?: boolean;
}) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.75 }}>
      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.04em' }}>
        {label}
        {required && (
          <Box component="span" sx={{ color: 'error.main', ml: 0.25 }}>
            *
          </Box>
        )}
      </Typography>
      {help && <HelpOutlineIcon sx={{ fontSize: 14, color: 'text.disabled' }} />}
    </Stack>
  );
}

interface EditContactInformationDialogProps {
  open: boolean;
  initialValues: ContactFormValues;
  onClose: () => void;
  onSave: (values: ContactFormValues) => void | Promise<void>;
}

export function EditContactInformationDialog({
  open,
  initialValues,
  onClose,
  onSave,
}: EditContactInformationDialogProps) {
  const [form, setForm] = useState<ContactFormValues>(initialValues);

  useEffect(() => {
    if (open) {
      setForm(initialValues);
    }
  }, [open, initialValues]);

  const updateField = (field: keyof ContactFormValues, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    await onSave(form);
    onClose();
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
        Edit my contact information
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 0 }}>
        <Stack spacing={2.5}>
          <Box>
            <FieldLabel label="NAME" required help />
            <TextField
              fullWidth
              size="small"
              value={form.lastName}
              onChange={(e) => updateField('lastName', e.target.value)}
              placeholder="DUPONT"
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <Box>
            <FieldLabel label="First name" required help />
            <TextField
              fullWidth
              size="small"
              value={form.firstName}
              onChange={(e) => updateField('firstName', e.target.value)}
              placeholder="Alice"
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <Box>
            <FieldLabel label="User Email" required />
            <TextField
              fullWidth
              size="small"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: form.email ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      edge="end"
                      aria-label="Clear user email"
                      onClick={() => updateField('email', '')}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />
          </Box>

          <Box>
            <FieldLabel label="Phone" required />
            <TextField
              fullWidth
              size="small"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="XX XX XX XX XX"
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ lineHeight: 1.6 }}>
            Your email and phone number will be used to notify you of available offers. Feel free
            to adjust your notification preferences in your profile if needed.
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
