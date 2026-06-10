'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

export type StatusType = 'completed' | 'incomplete' | 'optional';

export function StatusBadge({ status }: { status: StatusType }) {
  if (status === 'completed') {
    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.5}
        sx={{
          px: 1,
          py: 0.25,
          borderRadius: 1,
          bgcolor: 'rgba(21, 117, 56, 0.1)',
          border: '1px solid',
          borderColor: 'success.light',
        }}
      >
        <CheckCircleOutlineIcon sx={{ fontSize: 14, color: 'success.main' }} />
        <Typography variant="caption" fontWeight={700} color="success.main" sx={{ letterSpacing: '0.02em' }}>
          COMPLETED
        </Typography>
      </Stack>
    );
  }

  if (status === 'optional') {
    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.5}
        sx={{
          px: 1,
          py: 0.25,
          borderRadius: 1,
          bgcolor: 'grey.100',
          border: '1px solid',
          borderColor: 'grey.300',
        }}
      >
        <MoreHorizIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.02em' }}>
          OPTIONAL
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.5}
      sx={{
        px: 1,
        py: 0.25,
        borderRadius: 1,
        bgcolor: 'rgba(245, 158, 11, 0.1)',
        border: '1px solid',
        borderColor: 'warning.light',
      }}
    >
      <ErrorOutlineIcon sx={{ fontSize: 14, color: 'warning.main' }} />
      <Typography variant="caption" fontWeight={700} color="warning.dark" sx={{ letterSpacing: '0.02em' }}>
        TO BE COMPLETED
      </Typography>
    </Stack>
  );
}

export function ProfileCard({
  title,
  status,
  showEdit = true,
  onEditClick,
  children,
  sx,
}: {
  title: string;
  status?: StatusType;
  showEdit?: boolean;
  onEditClick?: () => void;
  children: React.ReactNode;
  sx?: object;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'grey.200',
        bgcolor: 'background.paper',
        height: '100%',
        ...sx,
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main">
              {title}
            </Typography>
            {status && <StatusBadge status={status} />}
          </Stack>
          {showEdit && (
            <IconButton
              size="small"
              aria-label={`Edit ${title}`}
              onClick={onEditClick}
              sx={{ color: 'text.secondary', mt: -0.5 }}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          )}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

export function ProfileField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 1.5 }}>
      <Box sx={{ color: 'text.secondary', mt: 0.25 }}>{icon}</Box>
      <Typography variant="body2" color="text.secondary">
        <Box component="span" fontWeight={600} color="text.primary">
          {label}
        </Box>{' '}
        {value}
      </Typography>
    </Stack>
  );
}
