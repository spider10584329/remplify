'use client';

import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Alert from '@mui/material/Alert';
import Link from 'next/link';
import type { CatalogEstablishment } from '@/lib/company-catalog-service';

type Props = {
  catalog: CatalogEstablishment[];
  establishmentId: number | '';
  serviceId: number | '';
  jobId: number | '';
  onEstablishmentChange: (id: number | '') => void;
  onServiceChange: (id: number | '') => void;
  onJobChange: (id: number | '') => void;
  required?: boolean;
};

export function CompanyCatalogFields({
  catalog,
  establishmentId,
  serviceId,
  jobId,
  onEstablishmentChange,
  onServiceChange,
  onJobChange,
  required = true,
}: Props) {
  const establishment = catalog.find((e) => e.id === establishmentId);
  const service = establishment?.services.find((s) => s.id === serviceId);

  if (catalog.length === 0) {
    return (
      <Alert severity="warning">
        No company catalog yet. Add establishments, services, and jobs under{' '}
        <Link href="/admin/company-settings">Company settings</Link> first.
      </Alert>
    );
  }

  return (
    <Stack spacing={2}>
      <TextField
        select
        label={required ? 'Establishment *' : 'Establishment'}
        size="small"
        fullWidth
        required={required}
        value={establishmentId === '' ? '' : String(establishmentId)}
        onChange={(e) => {
          const v = e.target.value;
          onEstablishmentChange(v ? Number(v) : '');
          onServiceChange('');
          onJobChange('');
        }}
      >
        {catalog.map((est) => (
          <MenuItem key={est.id} value={String(est.id)}>
            {est.name}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label={required ? 'Service *' : 'Service'}
        size="small"
        fullWidth
        required={required}
        disabled={!establishmentId}
        value={serviceId === '' ? '' : String(serviceId)}
        onChange={(e) => {
          const v = e.target.value;
          onServiceChange(v ? Number(v) : '');
          onJobChange('');
        }}
      >
        {(establishment?.services ?? []).map((svc) => (
          <MenuItem key={svc.id} value={String(svc.id)}>
            {svc.name}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label={required ? 'Job *' : 'Job'}
        size="small"
        fullWidth
        required={required}
        disabled={!serviceId}
        value={jobId === '' ? '' : String(jobId)}
        onChange={(e) => {
          const v = e.target.value;
          onJobChange(v ? Number(v) : '');
        }}
        helperText="Official role from your company catalog (same as job offers)"
      >
        {(service?.jobs ?? []).map((job) => (
          <MenuItem key={job.id} value={String(job.id)}>
            {job.name}
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}
