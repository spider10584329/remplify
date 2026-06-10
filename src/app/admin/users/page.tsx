'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BlockIcon from '@mui/icons-material/Block';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { AgentListItem } from '@/lib/admin-users-service';
import {
  AgentAvatar,
  AgentProfileDetailDialog,
  displayAgentName,
} from '@/components/admin/AgentProfileDetailDialog';

function cell(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : '—';
}

export default function AdminUsersPage() {
  const { showToast } = useMuiToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<AgentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [detailUser, setDetailUser] = useState<AgentListItem | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/users', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load users');
      }
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return users;
    }

    return users.filter((user) => {
      const p = user.profile;
      const haystack = [
        user.username,
        p?.firstName,
        p?.lastName,
        p?.email,
        p?.phone,
        p?.bank.iban,
        p?.bank.bic,
        p?.mailing.street,
        p?.mailing.city,
        p?.mailing.country,
        p?.trainingName,
        p?.situation,
        p?.identity.frontFileName,
        p?.identity.backFileName,
        p?.trainingDiplomaFileName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [searchQuery, users]);

  const updateStatus = async (userId: number, isActive: 0 | 1) => {
    setUpdatingId(userId);
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to update user');
      }

      setUsers((current) =>
        current.map((user) =>
          user.id === userId
            ? {
                ...user,
                isActive: data.user.isActive,
                status: data.user.status,
              }
            : user
        )
      );

      if (detailUser?.id === userId) {
        setDetailUser((current) =>
          current
            ? {
                ...current,
                isActive: data.user.isActive,
                status: data.user.status,
              }
            : null
        );
      }

      showToast(
        'success',
        isActive === 1 ? 'User Approved' : 'User Deactivated',
        data.message
      );
    } catch (err) {
      showToast(
        'error',
        'Update Failed',
        err instanceof Error ? err.message : 'Failed to update user'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        User management
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Agents who registered with your PulsePoint manager email appear here. Approve accounts
        before they can sign in. Use <strong>Detailed view</strong> for bank and document
        information.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search by name, username, email, phone, address, bank, training..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 3 }}
          />

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : filteredUsers.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 300,
                gap: 2,
              }}
            >
              <PersonAddIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
              <Typography variant="h6" color="text.secondary">
                {users.length === 0 ? 'No users yet' : 'No matching users'}
              </Typography>
              <Typography variant="body2" color="text.secondary" align="center">
                {users.length === 0
                  ? 'When an agent registers with your manager email, they will appear here for approval.'
                  : 'Try a different search term.'}
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Avatar</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>UserID</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Phone</TableCell>
                    <TableCell>Training</TableCell>
                    <TableCell>Degree</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                    <TableCell align="center">Detail </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredUsers.map((user) => {
                    const p = user.profile;
                    return (
                      <TableRow key={user.id} hover>
                        <TableCell>
                          <AgentAvatar user={user} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                          {displayAgentName(user)}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Typography variant="body2">{user.username}</Typography>
                        </TableCell>
                        <TableCell>{cell(p?.email)}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{cell(p?.phone)}</TableCell>
                        <TableCell>{cell(p?.trainingName)}</TableCell>
                        <TableCell>
                          {p?.hasDegree == null ? '—' : p.hasDegree ? 'Yes' : 'No'}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={user.status === 'active' ? 'Active' : 'Pending approval'}
                            size="small"
                            color={user.status === 'active' ? 'success' : 'warning'}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {user.status === 'pending' ? (
                            <Tooltip title="Approve">
                              <span>
                                <IconButton
                                  size="small"
                                  color="success"
                                  disabled={updatingId === user.id}
                                  aria-label="Approve user"
                                  onClick={() => updateStatus(user.id, 1)}
                                >
                                  <CheckCircleIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          ) : (
                            <Tooltip title="Deactivate">
                              <span>
                                <IconButton
                                  size="small"
                                  color="warning"
                                  disabled={updatingId === user.id}
                                  aria-label="Deactivate user"
                                  onClick={() => updateStatus(user.id, 0)}
                                >
                                  <BlockIcon fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Detailed view">
                            <IconButton
                              size="small"
                              color="primary"
                              aria-label="View user details"
                              onClick={() => setDetailUser(user)}
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <AgentProfileDetailDialog
        user={detailUser}
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
      />
    </Box>
  );
}
