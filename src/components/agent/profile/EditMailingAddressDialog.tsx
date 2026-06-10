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
import Link from '@mui/material/Link';
import CloseIcon from '@mui/icons-material/Close';
import ClearIcon from '@mui/icons-material/Clear';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';

export interface MailingAddressDetails {
  number: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

const emptyDetails: MailingAddressDetails = {
  number: '',
  street: '',
  city: '',
  postalCode: '',
  country: '',
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'grey.50',
    borderRadius: 1.5,
    '& fieldset': { borderColor: 'grey.300' },
    '&:hover fieldset': { borderColor: 'grey.400' },
    '&.Mui-focused fieldset': { borderColor: 'info.main' },
  },
};

export function formatMailingAddress(details: MailingAddressDetails) {
  const line1 = [details.number, details.street].filter(Boolean).join(' ').trim();
  const line2 = [details.postalCode, details.city].filter(Boolean).join(' ').trim();
  const parts = [line1, line2, details.country.trim()].filter(Boolean);
  return parts.join(', ');
}

function tryParseAddressLine(line: string): MailingAddressDetails {
  const trimmed = line.trim();
  if (!trimmed) {
    return { ...emptyDetails };
  }

  const parts = trimmed.split(',').map((p) => p.trim());
  if (parts.length >= 3) {
    const streetPart = parts[0] ?? '';
    const streetMatch = streetPart.match(/^(\S+)\s+(.+)$/);
    const cityPart = parts[1] ?? '';
    const cityMatch = cityPart.match(/^(\S+)\s+(.+)$/);

    return {
      number: streetMatch?.[1] ?? '',
      street: streetMatch?.[2] ?? streetPart,
      postalCode: cityMatch?.[1] ?? '',
      city: cityMatch?.[2] ?? cityPart,
      country: parts[2] ?? '',
    };
  }

  return { ...emptyDetails, street: trimmed };
}

function AddressField({
  label,
  value,
  onChange,
  placeholder,
  fullWidth = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  fullWidth?: boolean;
}) {
  return (
    <Box sx={{ width: fullWidth ? '100%' : 'auto' }}>
      <Typography
        variant="caption"
        fontWeight={700}
        color="text.secondary"
        sx={{ mb: 0.75, display: 'block', letterSpacing: '0.02em' }}
      >
        {label}
      </Typography>
      <TextField
        fullWidth={fullWidth}
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        sx={fieldSx}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PlaceOutlinedIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label={`Clear ${label}`}
                onClick={() => onChange('')}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        }}
      />
    </Box>
  );
}

interface EditMailingAddressDialogProps {
  open: boolean;
  initialDetails: MailingAddressDetails;
  onClose: () => void;
  onSave: (details: MailingAddressDetails) => void | Promise<void>;
}

type DialogView = 'search' | 'manual';

export function EditMailingAddressDialog({
  open,
  initialDetails,
  onClose,
  onSave,
}: EditMailingAddressDialogProps) {
  const [view, setView] = useState<DialogView>('search');
  const [searchAddress, setSearchAddress] = useState('');
  const [details, setDetails] = useState<MailingAddressDetails>(initialDetails);

  useEffect(() => {
    if (open) {
      setDetails(initialDetails);
      setSearchAddress(formatMailingAddress(initialDetails));
      setView('search');
    }
  }, [open, initialDetails]);

  const updateDetail = (field: keyof MailingAddressDetails, value: string) => {
    setDetails((prev) => ({ ...prev, [field]: value }));
  };

  const handleOpenManual = () => {
    if (searchAddress.trim()) {
      setDetails(tryParseAddressLine(searchAddress));
    }
    setView('manual');
  };

  const handleSave = async () => {
    if (view === 'search' && searchAddress.trim()) {
      await onSave(tryParseAddressLine(searchAddress));
    } else {
      await onSave(details);
    }
    onClose();
  };

  const actionButtons = (
    <>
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
    </>
  );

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
        Change my postal address
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 0 }}>
        {view === 'search' ? (
          <Stack spacing={2.5}>
            <AddressField
              label="Main residence address"
              value={searchAddress}
              onChange={setSearchAddress}
              placeholder="enter your postal address"
            />

            <Typography variant="body2" color="text.secondary" fontStyle="italic" sx={{ lineHeight: 1.6 }}>
              Your full address is essential for issuing your employment contracts and sending your
              payslip, if applicable. It also allows us to geolocate you and offer you jobs in your
              area.
            </Typography>

            <Link
              href="#"
              underline="always"
              variant="body2"
              sx={{ color: 'info.main', fontWeight: 500, cursor: 'pointer' }}
              onClick={(e) => {
                e.preventDefault();
                handleOpenManual();
              }}
            >
              I can&apos;t find my address
            </Link>
          </Stack>
        ) : (
          <Stack spacing={2.5}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr' },
                gap: 2,
              }}
            >
              <AddressField
                label="No."
                value={details.number}
                onChange={(v) => updateDetail('number', v)}
                placeholder="postal code"
              />
              <AddressField
                label="Street"
                value={details.street}
                onChange={(v) => updateDetail('street', v)}
                placeholder="street name"
              />
              <Box sx={{ gridColumn: '1 / -1' }}>
                <AddressField
                  label="City"
                  value={details.city}
                  onChange={(v) => updateDetail('city', v)}
                  placeholder="city name"
                />
              </Box>
              <Box
                sx={{
                  gridColumn: '1 / -1',
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 2,
                }}
              >
                <AddressField
                  label="Postal code"
                  value={details.postalCode}
                  onChange={(v) => updateDetail('postalCode', v)}
                  placeholder="postal code"
                />
                <AddressField
                  label="Country"
                  value={details.country}
                  onChange={(v) => updateDetail('country', v)}
                  placeholder="country name"
                />
              </Box>
            </Box>

            <Typography
              variant="body2"
              color="text.secondary"
              fontStyle="italic"
              sx={{ lineHeight: 1.6, textAlign: 'center' }}
            >
              Your full address is essential for issuing your employment contracts and sending your
              payslip, if applicable. It also allows us to geolocate you and offer you jobs in your
              area.
            </Typography>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', gap: 2, pb: 3, px: 3 }}>
        {actionButtons}
      </DialogActions>
    </Dialog>
  );
}
