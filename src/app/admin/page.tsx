'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import PeopleIcon from '@mui/icons-material/People';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import GavelIcon from '@mui/icons-material/Gavel';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import Link from 'next/link';

function decodeToken(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

interface DashboardData {
  users: { total: number; pending: number; active: number };
  workforce: {
    employees: number;
    absentToday: number;
    openOffers: number;
    pendingBids: number;
    activeSubstitutions: number;
  };
}

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      router.push('/?error=unauthorized');
      return;
    }

    const decodedToken = decodeToken(token);
    if (!decodedToken || decodedToken.role !== 'admin') {
      router.push('/?error=forbidden');
      return;
    }

    setUser(JSON.parse(userData));

    const load = async () => {
      try {
        const response = await fetch('/api/admin/stats', { credentials: 'include' });
        const json = await response.json();
        if (response.ok && json.success) {
          setData({ users: json.users, workforce: json.workforce });
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [router]);

  const statsCards = [
    {
      title: 'Active employees',
      value: data?.workforce.employees ?? 0,
      icon: <PeopleIcon />,
      color: '#3b82f6',
      bgColor: '#dbeafe',
      href: '/admin/employees',
    },
    {
      title: 'Pending approval',
      value: data?.users.pending ?? 0,
      icon: <PendingActionsIcon />,
      color: '#f59e0b',
      bgColor: '#fef3c7',
      href: '/admin/users',
    },
    {
      title: 'Absent today',
      value: data?.workforce.absentToday ?? 0,
      icon: <PersonOffIcon />,
      color: '#ef4444',
      bgColor: '#fee2e2',
      href: '/admin/attendance',
    },
    {
      title: 'Open job offers',
      value: data?.workforce.openOffers ?? 0,
      icon: <WorkOutlineIcon />,
      color: '#8b5cf6',
      bgColor: '#ede9fe',
      href: '/admin/offers',
    },
    {
      title: 'Bids to review',
      value: data?.workforce.pendingBids ?? 0,
      icon: <GavelIcon />,
      color: '#06b6d4',
      bgColor: '#cffafe',
      href: '/admin/offers',
    },
    {
      title: 'Active substitutions',
      value: data?.workforce.activeSubstitutions ?? 0,
      icon: <SwapHorizIcon />,
      color: '#10b981',
      bgColor: '#d1fae5',
      href: '/admin/substitutions',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Dashboard
      </Typography>
      {user?.email && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Signed in as {user.email}
        </Typography>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {statsCards.map((stat) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={stat.title}>
                <Card
                  component={Link}
                  href={stat.href}
                  sx={{
                    textDecoration: 'none',
                    transition: 'box-shadow 0.2s',
                    '&:hover': { boxShadow: 4 },
                  }}
                >
                  <CardContent>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: stat.bgColor,
                          color: stat.color,
                        }}
                      >
                        {stat.icon}
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          {stat.title}
                        </Typography>
                        <Typography variant="h4" fontWeight={700} color="text.primary">
                          {stat.value}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {(data?.users.pending ?? 0) > 0 && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {data?.users.pending} user{data?.users.pending === 1 ? '' : 's'} awaiting
                      approval
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Review registrations before they can sign in and bid on offers.
                    </Typography>
                  </Box>
                  <Button component={Link} href="/admin/users" variant="contained">
                    Review users
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}

          {(data?.workforce.absentToday ?? 0) > 0 && (
            <Card>
              <CardContent>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {data?.workforce.absentToday} absent employee
                      {data?.workforce.absentToday === 1 ? '' : 's'} today
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Assign replacement candidates to cover shifts.
                    </Typography>
                  </Box>
                  <Button
                    component={Link}
                    href="/admin/substitutions"
                    variant="contained"
                    color="warning"
                  >
                    Manage substitutions
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </Box>
  );
}
