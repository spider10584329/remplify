'use client';

import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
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
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';

function formatDate(date: Date) {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ mb: 0.75, display: 'block' }}>
      {children}
    </Typography>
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
  { id: 'period', label: 'Period', icon: <CalendarMonthOutlinedIcon fontSize="small" /> },
  { id: 'establishment', label: 'Establishment', icon: <BusinessOutlinedIcon fontSize="small" /> },
  { id: 'service', label: 'Service', icon: <AccountTreeOutlinedIcon fontSize="small" /> },
  { id: 'job', label: 'Job', icon: <PersonOutlineOutlinedIcon fontSize="small" /> },
  { id: 'contract', label: 'CONTRACT', icon: <EditNoteOutlinedIcon fontSize="small" /> },
  { id: 'actions', label: 'Actions', icon: null },
] as const;

export default function AgentHistoryPage() {
  const periodRange = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - 4);
    return `${formatDate(start)} - ${formatDate(end)}`;
  }, []);

  const [establishment, setEstablishment] = useState('');
  const [service, setService] = useState('');
  const [job, setJob] = useState('');
  const [contract, setContract] = useState('');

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
          My history
        </Typography>
        <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
          I&apos;m reviewing my past assignments.
        </Typography>
      </Stack>

      <Divider sx={{ mb: 3, borderColor: 'grey.300' }} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
            lg: 'repeat(5, 1fr)',
          },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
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
        </Box>
        <Box>
          <FilterLabel>Establishment</FilterLabel>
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
        </Box>
        <Box>
          <FilterLabel>Service</FilterLabel>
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
        </Box>
        <Box>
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
        </Box>
        <Box>
          <FilterLabel>CONTRACT</FilterLabel>
          <TextField
            select
            fullWidth
            size="small"
            value={contract}
            onChange={(e) => setContract(e.target.value)}
            displayEmpty
            sx={selectFieldSx}
            SelectProps={{
              displayEmpty: true,
              renderValue: (selected) =>
                selected ? (
                  String(selected)
                ) : (
                  <Stack direction="row" alignItems="center" spacing={1} color="text.secondary">
                    <EditNoteOutlinedIcon fontSize="small" />
                    <span>No selection</span>
                  </Stack>
                ),
            }}
          >
            <MenuItem value="">No selection</MenuItem>
          </TextField>
        </Box>
      </Box>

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
                      bgcolor: 'grey.100',
                      borderBottom: '1px solid',
                      borderColor: 'grey.300',
                      py: 1.5,
                      whiteSpace: 'nowrap',
                      textTransform: col.id === 'contract' ? 'uppercase' : 'none',
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={0.75}>
                      {col.icon}
                      <span>{col.label}</span>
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
                    No missions available.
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
