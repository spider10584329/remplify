'use client';

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

function formatDisplayDate(date: Dayjs) {
  return date.format('DD/MM/YYYY');
}

export interface PeriodRangeFieldProps {
  startDate: Dayjs;
  endDate: Dayjs;
  onChange: (start: Dayjs, end: Dayjs) => void;
  textFieldSx?: object;
}

export function PeriodRangeField({
  startDate,
  endDate,
  onChange,
  textFieldSx,
}: PeriodRangeFieldProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);

  const open = Boolean(anchorEl);
  const displayValue = `${formatDisplayDate(startDate)} - ${formatDisplayDate(endDate)}`;

  useEffect(() => {
    if (open) {
      setDraftStart(startDate);
      setDraftEnd(endDate);
    }
  }, [open, startDate, endDate]);

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleApply = () => {
    const start = draftStart.startOf('day');
    let end = draftEnd.startOf('day');
    if (end.isBefore(start)) {
      end = start;
    }
    onChange(start, end);
    handleClose();
  };

  return (
    <>
      <TextField
        fullWidth
        size="small"
        value={displayValue}
        InputProps={{
          readOnly: true,
          startAdornment: (
            <InputAdornment position="start">
              <CalendarMonthOutlinedIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label="Select date range"
                onClick={handleOpen}
              >
                <CalendarMonthOutlinedIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        }}
        sx={textFieldSx}
      />

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              p: 2.5,
              borderRadius: 2,
              minWidth: 320,
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
            },
          },
        }}
      >
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Typography variant="subtitle2" fontWeight={700} color="primary.main" sx={{ mb: 2 }}>
            Select period
          </Typography>
          <Stack spacing={2}>
            <DatePicker
              label="Start date"
              value={draftStart}
              onChange={(value) => value && setDraftStart(value)}
              slotProps={{
                textField: { size: 'small', fullWidth: true },
              }}
            />
            <DatePicker
              label="End date"
              value={draftEnd}
              onChange={(value) => value && setDraftEnd(value)}
              minDate={draftStart}
              slotProps={{
                textField: { size: 'small', fullWidth: true },
              }}
            />
            <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ pt: 1 }}>
              <Button
                size="small"
                onClick={handleClose}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Cancel
              </Button>
              <Button
                size="small"
                variant="contained"
                onClick={handleApply}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  boxShadow: 'none',
                  '&:hover': { boxShadow: 'none' },
                }}
              >
                Apply
              </Button>
            </Stack>
          </Stack>
        </LocalizationProvider>
      </Popover>
    </>
  );
}

export function getDefaultPeriodRange(monthsBack = 1) {
  const end = dayjs().startOf('day');
  const start = end.subtract(monthsBack, 'month');
  return { start, end };
}
