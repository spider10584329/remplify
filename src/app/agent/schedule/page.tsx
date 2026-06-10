'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { MissionScheduleSidebar } from '@/components/agent/MissionScheduleSidebar';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_ROW_HEIGHT = 48;
const CALENDAR_GRID_COLUMNS = '64px repeat(7, 1fr)';
const MINI_DAY_LABELS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];
const WEEKDAY_LABELS = ['Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.', 'Sun.'];

function startOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isSameWeek(day: Date, weekStart: Date) {
  const weekEnd = addDays(weekStart, 6);
  return day >= weekStart && day <= weekEnd;
}

function formatHour(hour: number) {
  return `${hour.toString().padStart(2, '0')}:00`;
}

function formatMonthYear(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatWeekRange(weekStart: Date) {
  const weekEnd = addDays(weekStart, 6);
  const startStr = weekStart.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const endStr = weekEnd.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  return `Week of ${startStr} to ${endStr}`;
}

function dayKey(date: Date) {
  return date.toLocaleDateString('en-CA');
}

type ScheduleMission = {
  id: number;
  date: string;
  startHour: number;
  endHour: number;
  status: string;
  jobTitle: string;
};

function formatDayHeader(date: Date) {
  const weekday = WEEKDAY_LABELS[date.getDay() === 0 ? 6 : date.getDay() - 1];
  const dayMonth = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${weekday} ${dayMonth}`;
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

function DayDot({ active, onDark }: { active?: boolean; onDark?: boolean }) {
  return (
    <Box
      sx={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        bgcolor: onDark ? 'info.light' : active ? 'info.main' : 'grey.400',
        mt: 0.5,
      }}
    />
  );
}

export default function AgentSchedulePage() {
  const today = useMemo(() => new Date(), []);
  const [viewDate, setViewDate] = useState(() => new Date());
  const [missions, setMissions] = useState<ScheduleMission[]>([]);

  const weekStart = useMemo(() => startOfWeek(viewDate), [viewDate]);
  const weekStartKey = dayKey(weekStart);

  const loadSchedule = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/agent/schedule?weekStart=${encodeURIComponent(weekStartKey)}`,
        { credentials: 'include' }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setMissions(data.missions);
      }
    } catch {
      setMissions([]);
    }
  }, [weekStartKey]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  useEffect(() => {
    const onUpdate = () => loadSchedule();
    window.addEventListener('remplify:missions-updated', onUpdate);
    return () => window.removeEventListener('remplify:missions-updated', onUpdate);
  }, [loadSchedule]);

  const missionAt = (day: Date, hour: number) => {
    const key = dayKey(day);
    return missions.find(
      (m) => m.date === key && hour >= m.startHour && hour < m.endHour
    );
  };

  const missionCellSx = (mission: ScheduleMission | undefined) => {
    if (!mission) return { bgcolor: 'background.paper' };
    if (mission.status === 'accepted') {
      return { bgcolor: 'rgba(21, 117, 56, 0.12)', borderLeft: '3px solid', borderColor: 'success.main' };
    }
    if (mission.status === 'pending') {
      return { bgcolor: 'rgba(245, 158, 11, 0.12)', borderLeft: '3px solid', borderColor: 'warning.main' };
    }
    return { bgcolor: 'rgba(239, 68, 68, 0.08)', borderLeft: '3px solid', borderColor: 'error.light' };
  };

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const monthGrid = useMemo(
    () => getMonthGrid(viewDate.getFullYear(), viewDate.getMonth()),
    [viewDate]
  );

  const goToPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, prev.getDate()));
  };

  const goToNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, prev.getDate()));
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        alignItems={{ xs: 'flex-start', md: 'baseline' }}
        spacing={{ xs: 1, md: 2 }}
        sx={{ mb: 2 }}
      >
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: 'primary.main',
            textTransform: 'uppercase',
          }}
        >
          My schedule
        </Typography>
        <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
          I visualize my schedule and upcoming tasks.
        </Typography>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'grey.300' }} />

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(0, 1fr) minmax(260px, 300px)',
          },
          alignItems: 'stretch',
        }}
      >
        {/* Weekly calendar — left (~75%) */}
        <Box sx={{ minWidth: 0 }}>
          <Card
            elevation={0}
            sx={{
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'grey.200',
              overflow: 'hidden',
              height: '100%',
            }}
          >
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'grey.200' }}>
              <Typography variant="h6" fontWeight={700} color="primary.main" align="center">
                {formatMonthYear(weekStart)}
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 0.5 }}>
                {formatWeekRange(weekStart)}
              </Typography>
            </Box>

            <Box sx={{ overflowX: 'auto' }}>
              <Box sx={{ minWidth: 720 }}>
                <Box
                  sx={{
                    maxHeight: 640,
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    scrollbarGutter: 'stable',
                  }}
                >
                  {/* Day headers — sticky inside scroll area so column widths match body */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: CALENDAR_GRID_COLUMNS,
                      borderBottom: '1px solid',
                      borderColor: 'grey.200',
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <Box sx={{ borderRight: '1px solid', borderColor: 'grey.200', bgcolor: 'grey.50' }} />
                    {weekDays.map((day) => {
                      const isToday = isSameDay(day, today);
                      return (
                        <Box
                          key={day.toISOString()}
                          sx={{
                            py: 1.25,
                            px: 1,
                            textAlign: 'center',
                            borderRight: '1px solid',
                            borderColor: 'grey.200',
                            bgcolor: isToday ? 'primary.main' : 'background.paper',
                            color: isToday ? 'primary.contrastText' : 'text.primary',
                            '&:last-of-type': { borderRight: 0 },
                          }}
                        >
                          <Typography variant="caption" fontWeight={700} display="block">
                            {formatDayHeader(day)}
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                            <DayDot active={isToday} onDark={isToday} />
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>

                  {/* Time grid — 24 hours with 30-minute divider lines */}
                  {HOURS.map((hour) => (
                    <Box
                      key={hour}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: CALENDAR_GRID_COLUMNS,
                        height: HOUR_ROW_HEIGHT,
                        borderBottom: '1px solid',
                        borderColor: 'grey.200',
                      }}
                    >
                      <Box
                        sx={{
                          px: 1,
                          py: 0.5,
                          borderRight: '1px solid',
                          borderColor: 'grey.200',
                          bgcolor: 'grey.50',
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'center',
                          position: 'relative',
                        }}
                      >
                        <Typography variant="caption" color="text.secondary" fontWeight={500}>
                          {formatHour(hour)}
                        </Typography>
                        <Box
                          sx={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: '50%',
                            borderTop: '1px solid',
                            borderColor: 'grey.100',
                            pointerEvents: 'none',
                          }}
                        />
                      </Box>
                      {weekDays.map((day) => {
                        const cellMission = missionAt(day, hour);
                        return (
                        <Box
                          key={`${day.toISOString()}-${hour}`}
                          sx={{
                            position: 'relative',
                            borderRight: '1px solid',
                            borderColor: 'grey.200',
                            ...missionCellSx(cellMission),
                            '&:last-of-type': { borderRight: 0 },
                            '&::after': {
                              content: '""',
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              top: '50%',
                              borderTop: '1px solid',
                              borderColor: 'grey.100',
                              pointerEvents: 'none',
                            },
                          }}
                        />
                      );
                      })}
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Card>
        </Box>

        {/* Sidebar — right (~25%) */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            minHeight: { md: '100%' },
          }}
        >
            <Card
              elevation={0}
              sx={{
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'grey.200',
                flexShrink: 0,
              }}
            >
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ mb: 1.5 }}
                >
                  <IconButton size="small" onClick={goToPrevMonth} aria-label="Previous month">
                    <ChevronLeftIcon />
                  </IconButton>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                    {formatMonthYear(viewDate)}
                  </Typography>
                  <IconButton size="small" onClick={goToNextMonth} aria-label="Next month">
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    gap: 0.5,
                    mb: 0.5,
                  }}
                >
                  {MINI_DAY_LABELS.map((label) => (
                    <Typography
                      key={label}
                      variant="caption"
                      align="center"
                      color="text.secondary"
                      fontWeight={600}
                      sx={{ fontSize: '0.65rem' }}
                    >
                      {label}
                    </Typography>
                  ))}
                </Box>

                {Array.from({ length: monthGrid.length / 7 }, (_, weekIndex) => {
                  const weekCells = monthGrid.slice(weekIndex * 7, weekIndex * 7 + 7);
                  const weekHasSelected = weekCells.some(
                    (d) => d && isSameWeek(d, weekStart)
                  );

                  return (
                    <Box
                      key={weekIndex}
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(7, 1fr)',
                        gap: 0.5,
                        borderRadius: 1,
                        bgcolor: weekHasSelected ? 'rgba(59, 130, 246, 0.08)' : 'transparent',
                        py: 0.25,
                      }}
                    >
                      {weekCells.map((day, dayIndex) => {
                        if (!day) {
                          return <Box key={`empty-${weekIndex}-${dayIndex}`} sx={{ height: 32 }} />;
                        }
                        const isSelected = isSameDay(day, viewDate);
                        const isToday = isSameDay(day, today);

                        return (
                          <Box
                            key={day.toISOString()}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              height: 32,
                            }}
                          >
                            <Box
                              onClick={() => setViewDate(new Date(day))}
                              sx={{
                                width: 28,
                                height: 28,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '50%',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: isSelected || isToday ? 700 : 400,
                                color: isSelected ? 'info.main' : 'text.primary',
                                border: isSelected ? '2px solid' : 'none',
                                borderColor: 'info.main',
                                bgcolor: isToday && !isSelected ? 'grey.100' : 'transparent',
                                '&:hover': { bgcolor: 'grey.100' },
                              }}
                            >
                              {day.getDate()}
                            </Box>
                          </Box>
                        );
                      })}
                    </Box>
                  );
                })}
              </CardContent>
            </Card>

            <MissionScheduleSidebar />
        </Box>
      </Box>
    </Box>
  );
}
