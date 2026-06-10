'use client';

import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import NightsStayOutlinedIcon from '@mui/icons-material/NightsStayOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import AddIcon from '@mui/icons-material/Add';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import InputLabel from '@mui/material/InputLabel';

function formatDate(date: Date) {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function FilterLabel({ children, help }: { children: React.ReactNode; help?: boolean }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.75 }}>
      <Typography variant="caption" fontWeight={600} color="text.secondary">
        {children}
      </Typography>
      {help && (
        <HelpOutlineIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
      )}
    </Stack>
  );
}

const selectFieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'grey.50',
    borderRadius: 1.5,
    fontSize: '0.875rem',
    '& fieldset': { borderColor: 'grey.300' },
    '&:hover fieldset': { borderColor: 'grey.400' },
  },
  '& .MuiSelect-select': {
    display: 'flex',
    alignItems: 'center',
    gap: 1,
    py: 1.25,
  },
};

const tableColumns = [
  { id: 'period', label: 'Period', icon: <CalendarMonthOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'establishment', label: 'Establishment', icon: <BusinessOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'service', label: 'Service', icon: <AccountTreeOutlinedIcon fontSize="small" />, sorted: true },
  { id: 'job', label: 'Job', icon: <PersonOutlineOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'status', label: 'Status', icon: <FolderOutlinedIcon fontSize="small" />, sorted: false },
  { id: 'actions', label: 'Actions', icon: null, sorted: false },
] as const;

export default function AgentOffersPage() {
  const periodRange = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    return `${formatDate(start)} - ${formatDate(end)}`;
  }, []);

  const [establishment, setEstablishment] = useState('');
  const [service, setService] = useState('');
  const [job, setJob] = useState('');
  const [shift, setShift] = useState('all');
  const [status, setStatus] = useState('all');
  const [derogation, setDerogation] = useState('no');

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        alignItems={{ xs: 'flex-start', lg: 'center' }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'flex-start', md: 'baseline' }}
          flexWrap="wrap"
          gap={{ xs: 1, md: 2 }}
          sx={{ flex: 1 }}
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
            My offers
          </Typography>
          <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
            I consult and apply for available positions.
          </Typography>
          <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: 'warning.dark' }}>
            <ErrorOutlineOutlinedIcon sx={{ fontSize: 20, color: 'warning.main' }} />
            <Typography
              variant="body2"
              sx={{
                color: 'warning.dark',
                fontWeight: 600,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              I&apos;m completing my registration!
            </Typography>
          </Stack>
        </Stack>
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            borderColor: 'info.main',
            color: 'info.main',
            px: 2.5,
            whiteSpace: 'nowrap',
            '&:hover': {
              borderColor: 'info.dark',
              bgcolor: 'rgba(59, 130, 246, 0.04)',
            },
          }}
        >
          See more offers
        </Button>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'grey.300' }} />

      {/* Filters */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel>Period</FilterLabel>
          <TextField
            fullWidth
            size="small"
            value={periodRange}
            InputProps={{
              readOnly: true,
              startAdornment: (
                <InputAdornment position="start">
                  <CalendarMonthOutlinedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" edge="end" aria-label="Open calendar">
                    <CalendarMonthOutlinedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={selectFieldSx}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel help>Establishment</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={establishment}
            onChange={(e) => setEstablishment(e.target.value)}
            displayEmpty
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <BusinessOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel help>Service</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={service}
            onChange={(e) => setService(e.target.value)}
            displayEmpty
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <AccountTreeOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel>Job</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={job}
            onChange={(e) => setJob(e.target.value)}
            displayEmpty
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <PersonOutlineOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel>Day/night shift</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <NightsStayOutlinedIcon fontSize="small" color="action" />
                  <span>{value === 'all' ? 'All' : value}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="day">Day</MenuItem>
            <MenuItem value="night">Night</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel>Status</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <FolderOutlinedIcon fontSize="small" color="action" />
                  <span>{value === 'all' ? 'All' : value}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="open">Open</MenuItem>
            <MenuItem value="applied">Applied</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <FilterLabel>Derogation from working hours</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={derogation}
            onChange={(e) => setDerogation(e.target.value)}
            sx={selectFieldSx}
            SelectProps={{
              renderValue: (value) => (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <WarningAmberOutlinedIcon fontSize="small" color="action" />
                  <span style={{ textTransform: 'capitalize' }}>{value}</span>
                </Stack>
              ),
            }}
          >
            <MenuItem value="no">No</MenuItem>
            <MenuItem value="yes">Yes</MenuItem>
          </TextField>
        </Grid>
      </Grid>

      {/* Results table */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'grey.200',
          overflow: 'hidden',
        }}
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                {tableColumns.map((col) => (
                  <TableCell
                    key={col.id}
                    align={col.id === 'actions' ? 'right' : 'left'}
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      color: 'text.primary',
                      bgcolor: col.sorted ? 'grey.200' : 'grey.100',
                      borderBottom: '1px solid',
                      borderColor: 'grey.300',
                      py: 1.5,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                      {col.icon}
                      <span>{col.label}</span>
                      {col.sorted && <KeyboardArrowDownIcon sx={{ fontSize: 18 }} />}
                    </Stack>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell
                  colSpan={tableColumns.length}
                  sx={{
                    border: 0,
                    py: 10,
                    textAlign: 'center',
                  }}
                >
                  <Typography variant="body1" color="text.secondary">
                    No offers available matching these criteria.
                  </Typography>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
