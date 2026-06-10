'use client';

import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import { useMuiToast } from '@/components/ui/MuiToastProvider';
import type { CatalogEstablishment } from '@/lib/company-catalog-service';

export default function AdminCompanySettingsPage() {
  const { showToast } = useMuiToast();
  const [catalog, setCatalog] = useState<CatalogEstablishment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [newEstablishment, setNewEstablishment] = useState('');
  const [newServiceByEst, setNewServiceByEst] = useState<Record<number, string>>({});
  const [newJobBySvc, setNewJobBySvc] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/company-catalog', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load');
      }
      setCatalog(data.catalog);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const postItem = async (body: object) => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/company-catalog', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to save');
      }
      setCatalog(data.catalog);
      showToast('success', 'Saved', 'Company catalog updated');
      return true;
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const removeItem = async (type: 'establishment' | 'service' | 'job', id: number) => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/company-catalog', {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to delete');
      }
      setCatalog(data.catalog);
      showToast('success', 'Removed', 'Item deleted');
    } catch (err) {
      showToast('error', 'Error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const addEstablishment = async () => {
    if (!newEstablishment.trim()) return;
    const ok = await postItem({ type: 'establishment', name: newEstablishment });
    if (ok) setNewEstablishment('');
  };

  const addService = async (establishmentId: number) => {
    const name = newServiceByEst[establishmentId]?.trim();
    if (!name) return;
    const ok = await postItem({ type: 'service', establishmentId, name });
    if (ok) setNewServiceByEst((prev) => ({ ...prev, [establishmentId]: '' }));
  };

  const addJob = async (serviceId: number) => {
    const name = newJobBySvc[serviceId]?.trim();
    if (!name) return;
    const ok = await postItem({ type: 'job', serviceId, name });
    if (ok) setNewJobBySvc((prev) => ({ ...prev, [serviceId]: '' }));
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        Company settings
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Register establishments, services, and jobs for your company. Agents use these values
        to filter offers; job postings must use the same labels.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <BusinessOutlinedIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              Add establishment
            </Typography>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Establishment name"
              size="small"
              fullWidth
              value={newEstablishment}
              onChange={(e) => setNewEstablishment(e.target.value)}
              placeholder="e.g. Clinique Saint-Jean"
            />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              disabled={submitting || !newEstablishment.trim()}
              onClick={addEstablishment}
              sx={{ whiteSpace: 'nowrap' }}
            >
              Add
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : catalog.length === 0 ? (
        <Alert severity="info">
          No establishments yet. Add your first establishment above, then add services and jobs
          under it.
        </Alert>
      ) : (
        catalog.map((est) => (
          <Card key={est.id} sx={{ mb: 2 }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Stack direction="row" spacing={1} alignItems="center">
                  <BusinessOutlinedIcon fontSize="small" color="action" />
                  <Typography variant="subtitle1" fontWeight={700}>
                    {est.name}
                  </Typography>
                </Stack>
                <IconButton
                  size="small"
                  color="error"
                  disabled={submitting}
                  onClick={() => removeItem('establishment', est.id)}
                  aria-label="Delete establishment"
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                <AccountTreeOutlinedIcon fontSize="small" color="action" />
                <Typography variant="subtitle2" fontWeight={600}>
                  Services
                </Typography>
              </Stack>

              {est.services.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  No services for this establishment yet.
                </Typography>
              ) : (
                est.services.map((svc) => (
                  <Box key={svc.id} sx={{ ml: 2, mb: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={600}>
                        {svc.name}
                      </Typography>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={submitting}
                        onClick={() => removeItem('service', svc.id)}
                        aria-label="Delete service"
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>

                    <Stack spacing={0.5} sx={{ ml: 2, mt: 1 }}>
                      {svc.jobs.map((job) => (
                        <Stack
                          key={job.id}
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                        >
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <PersonOutlineOutlinedIcon
                              sx={{ fontSize: 16, color: 'text.secondary' }}
                            />
                            <Typography variant="body2">{job.name}</Typography>
                          </Stack>
                          <IconButton
                            size="small"
                            color="error"
                            disabled={submitting}
                            onClick={() => removeItem('job', job.id)}
                            aria-label="Delete job"
                          >
                            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Stack>
                      ))}
                    </Stack>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1, ml: 2 }}>
                      <TextField
                        size="small"
                        placeholder="New job title"
                        value={newJobBySvc[svc.id] ?? ''}
                        onChange={(e) =>
                          setNewJobBySvc((prev) => ({ ...prev, [svc.id]: e.target.value }))
                        }
                        sx={{ maxWidth: 280 }}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={submitting || !(newJobBySvc[svc.id] ?? '').trim()}
                        onClick={() => addJob(svc.id)}
                      >
                        Add job
                      </Button>
                    </Stack>
                  </Box>
                ))
              )}

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1 }}>
                <TextField
                  size="small"
                  placeholder="New service name"
                  value={newServiceByEst[est.id] ?? ''}
                  onChange={(e) =>
                    setNewServiceByEst((prev) => ({ ...prev, [est.id]: e.target.value }))
                  }
                  sx={{ maxWidth: 320 }}
                />
                <Button
                  size="small"
                  variant="outlined"
                  disabled={submitting || !(newServiceByEst[est.id] ?? '').trim()}
                  onClick={() => addService(est.id)}
                >
                  Add service
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  );
}
