'use client';

import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarOutlined';

const DAY_LABELS = ['lu', 'ma', 'me', 'je', 've', 'sa', 'di'];

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isBefore(a: Date, b: Date) {
  return startOfDay(a).getTime() < startOfDay(b).getTime();
}

function isInRange(day: Date, start: Date, end: Date) {
  const time = startOfDay(day).getTime();
  const min = Math.min(startOfDay(start).getTime(), startOfDay(end).getTime());
  const max = Math.max(startOfDay(start).getTime(), startOfDay(end).getTime());
  return time >= min && time <= max;
}

export function formatDateRange(start: Date, end: Date) {
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  return `${fmt(start)} - ${fmt(end)}`;
}

function getMonthGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export interface DateRange {
  start: Date;
  end: Date;
}

interface DateRangePickerFieldProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  sx?: object;
}

export function DateRangePickerField({ value, onChange, sx }: DateRangePickerFieldProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [viewMonth, setViewMonth] = useState(() => new Date(value.end));
  const [selectingStart, setSelectingStart] = useState<Date | null>(null);

  const open = Boolean(anchorEl);
  const monthGrid = useMemo(
    () => getMonthGrid(viewMonth.getFullYear(), viewMonth.getMonth()),
    [viewMonth]
  );

  const rangeStart = isBefore(value.start, value.end) ? value.start : value.end;
  const rangeEnd = isBefore(value.start, value.end) ? value.end : value.start;

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    setViewMonth(new Date(value.end));
    setSelectingStart(null);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSelectingStart(null);
  };

  const handleDayClick = (day: Date) => {
    if (!selectingStart) {
      setSelectingStart(day);
      return;
    }

    let start = selectingStart;
    let end = day;
    if (isBefore(end, start)) {
      [start, end] = [end, start];
    }

    onChange({ start: startOfDay(start), end: startOfDay(end) });
    setSelectingStart(null);
    handleClose();
  };

  const goToPrevMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  return (
    <>
      <TextField
        fullWidth
        size="small"
        value={formatDateRange(value.start, value.end)}
        onClick={handleOpen}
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
                aria-label="Open calendar"
                onClick={handleOpen}
                tabIndex={-1}
              >
                <CalendarMonthOutlinedIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        }}
        sx={{
          cursor: 'pointer',
          '& .MuiOutlinedInput-root': {
            cursor: 'pointer',
            bgcolor: 'grey.50',
            borderRadius: 1.5,
            fontSize: '0.875rem',
            '& fieldset': { borderColor: 'grey.300' },
            '&:hover fieldset': { borderColor: 'grey.400' },
          },
          '& .MuiInputBase-input': {
            cursor: 'pointer',
          },
          ...sx,
        }}
      />

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              mt: 0.5,
              p: 2,
              borderRadius: 2,
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
              minWidth: 300,
            },
          },
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
          <IconButton size="small" onClick={goToPrevMonth} aria-label="Previous month">
            <ChevronLeftIcon />
          </IconButton>
          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
            {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Typography>
          <IconButton size="small" onClick={goToNextMonth} aria-label="Next month">
            <ChevronRightIcon />
          </IconButton>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 0.25,
            mb: 0.5,
          }}
        >
          {DAY_LABELS.map((label) => (
            <Typography
              key={label}
              variant="caption"
              align="center"
              color="text.secondary"
              fontWeight={600}
              sx={{ fontSize: '0.7rem' }}
            >
              {label}
            </Typography>
          ))}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 0.25,
          }}
        >
          {monthGrid.map((day, index) => {
            if (!day) {
              return <Box key={`empty-${index}`} sx={{ height: 36 }} />;
            }

            const selected = selectingStart
              ? isSameDay(day, selectingStart)
              : isInRange(day, rangeStart, rangeEnd);
            const isEdge =
              !selectingStart &&
              (isSameDay(day, rangeStart) || isSameDay(day, rangeEnd));

            return (
              <Box
                key={day.toISOString()}
                onClick={() => handleDayClick(day)}
                sx={{
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.8125rem',
                  fontWeight: isEdge || (selectingStart && selected) ? 700 : 400,
                  bgcolor: selected ? 'info.main' : 'transparent',
                  color: selected ? 'primary.contrastText' : 'text.primary',
                  borderRadius: isEdge || selectingStart ? '50%' : selected ? 0 : '50%',
                  '&:hover': {
                    bgcolor: selected ? 'info.dark' : 'grey.100',
                  },
                }}
              >
                {day.getDate()}
              </Box>
            );
          })}
        </Box>
      </Popover>
    </>
  );
}
