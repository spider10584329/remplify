'use client';

import { useEffect, useState } from 'react';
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
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';

export interface BankDetails {
  iban: string;
  bic: string;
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

function BankField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <Box>
      <Typography
        variant="caption"
        fontWeight={700}
        color="text.secondary"
        sx={{ mb: 0.75, display: 'block', letterSpacing: '0.02em' }}
      >
        {label}
      </Typography>
      <TextField
        fullWidth
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        sx={fieldSx}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <AccountBalanceOutlinedIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
        }}
      />
    </Box>
  );
}

export function formatBankDetailsDisplay(details: BankDetails) {
  const iban = details.iban.trim();
  const bic = details.bic.trim();
  if (!iban && !bic) {
    return '';
  }
  const parts: string[] = [];
  if (iban) {
    parts.push(`IBAN: ${iban}`);
  }
  if (bic) {
    parts.push(`BIC: ${bic}`);
  }
  return parts.join(' · ');
}

interface EditBankDetailsDialogProps {
  open: boolean;
  initialDetails: BankDetails;
  onClose: () => void;
  onSave: (details: BankDetails) => void | Promise<void>;
}

export function EditBankDetailsDialog({
  open,
  initialDetails,
  onClose,
  onSave,
}: EditBankDetailsDialogProps) {
  const [details, setDetails] = useState<BankDetails>(initialDetails);

  useEffect(() => {
    if (open) {
      setDetails(initialDetails);
    }
  }, [open, initialDetails]);

  const handleSave = async () => {
    await onSave({
      iban: details.iban.trim(),
      bic: details.bic.trim(),
    });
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
        Change my bank details
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 0 }}>
        <Stack spacing={2.5}>
          <BankField
            label="IBAN"
            value={details.iban}
            onChange={(iban) => setDetails((prev) => ({ ...prev, iban }))}
            placeholder="FR76 XXXX XXXX XXXX XXXX XX"
          />
          <BankField
            label="BIC"
            value={details.bic}
            onChange={(bic) => setDetails((prev) => ({ ...prev, bic }))}
            placeholder="SBEXXXXXXXX"
          />
          <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ lineHeight: 1.6 }}>
            Your bank details will only be transmitted to the establishments where you carry out your
            duties in order to process the payment of your salary.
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
