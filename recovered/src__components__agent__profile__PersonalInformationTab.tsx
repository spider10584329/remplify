'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { ProfileCard, ProfileField } from './shared';
import { EditContactModal } from './EditContactModal';
import { EditMaritalStatusModal } from './EditMaritalStatusModal';
import { EditIdentityDocumentModal } from './EditIdentityDocumentModal';
import { EditMailingAddressModal } from './EditMailingAddressModal';
import { EditBankDetailsModal } from './EditBankDetailsModal';
import {
  AgentProfileData,
  formatDateOfBirth,
  formatDisplayName,
  formatDisplayValue,
  getPersonalSectionStatus,
  ProfileSection,
} from '@/lib/agent-profile';

type ModalKey = 'contact' | 'marital' | 'identity' | 'mailing' | 'bank' | null;

interface PersonalInformationTabProps {
  username: string;
  profile: AgentProfileData;
  onUpdateSection: (section: ProfileSection, data: Record<string, unknown>) => Promise<unknown>;
}

export function PersonalInformationTab({
  username,
  profile,
  onUpdateSection,
}: PersonalInformationTabProps) {
  const [activeModal, setActiveModal] = useState<ModalKey>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  const sectionStatus = getPersonalSectionStatus(profile);

  const handleSave = async (section: ProfileSection, data: Record<string, unknown>) => {
    try {
      await onUpdateSection(section, data);
      setSnackbar({ open: true, message: 'Profile saved successfully', severity: 'success' });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err instanceof Error ? err.message : 'Failed to save',
        severity: 'error',
      });
      throw err;
    }
  };

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: '1fr', md: 'minmax(280px, 1fr) 1fr 1fr' },
          gridTemplateRows: { xs: 'auto', md: '1fr 1fr' },
          alignItems: 'stretch',
        }}
      >
        <Box sx={{ gridColumn: { xs: '1', md: '1' }, gridRow: { xs: 'auto', md: '1 / 3' } }}>
          <ProfileCard
            title="Contact"
            status={sectionStatus.contact}
            onEdit={() => setActiveModal('contact')}
            sx={{ height: '100%' }}
          >
            <Stack alignItems="center" spacing={1.5}>
              <Avatar sx={{ width: 120, height: 120, bgcolor: 'primary.main' }}>
                <PersonOutlineIcon sx={{ fontSize: 64 }} />
              </Avatar>
              <Link href="#" underline="hover" variant="body2" sx={{ color: 'info.main', fontWeight: 600 }}>
                Edit the photo
              </Link>
              <Typography variant="h6" fontWeight={700}>
                {formatDisplayName(profile)}
              </Typography>
              <Box sx={{ width: '100%', mt: 1 }}>
                <ProfileField
                  icon={<PhoneOutlinedIcon fontSize="small" />}
                  label="Mobile phone:"
                  value={formatDisplayValue(profile.phone)}
                />
                <ProfileField
                  icon={<EmailOutlinedIcon fontSize="small" />}
                  label="Username:"
                  value={username || 'Not specified'}
                />
              </Box>
            </Stack>
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '1' } }}>
          <ProfileCard
            title="Marital status"
            status={sectionStatus.marital}
            onEdit={() => setActiveModal('marital')}
            sx={{ height: '100%' }}
          >
            <ProfileField
              icon={<CalendarTodayOutlinedIcon fontSize="small" />}
              label="Date of birth :"
              value={formatDateOfBirth(profile.dateOfBirth)}
            />
            <ProfileField
              icon={<PlaceOutlinedIcon fontSize="small" />}
              label="Place of birth :"
              value={formatDisplayValue(profile.placeOfBirth)}
            />
            <ProfileField
              icon={<BadgeOutlinedIcon fontSize="small" />}
              label="Social security number:"
              value={formatDisplayValue(profile.socialSecurityNumber)}
            />
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '1' } }}>
          <ProfileCard
            title="Identity document"
            status={sectionStatus.identity}
            onEdit={() => setActiveModal('identity')}
            sx={{ height: '100%' }}
          >
            {profile.identityDocumentAdded ? (
              <Typography variant="body2" color="text.secondary">
                Identity document has been added.
              </Typography>
            ) : (
              <Typography variant="body2" sx={{ color: 'warning.dark', fontStyle: 'italic' }}>
                You have not added your identity document.
              </Typography>
            )}
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '2' } }}>
          <ProfileCard
            title="Mailing address"
            status={sectionStatus.mailing}
            onEdit={() => setActiveModal('mailing')}
            sx={{ height: '100%' }}
          >
            <ProfileField
              icon={<PlaceOutlinedIcon fontSize="small" />}
              label="Main residence address:"
              value={formatDisplayValue(profile.mainResidenceAddress)}
            />
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '2' } }}>
          <ProfileCard
            title="Bank details"
            status={sectionStatus.bank}
            onEdit={() => setActiveModal('bank')}
            sx={{ height: '100%' }}
          >
            {profile.bankDetails ? (
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                {profile.bankDetails}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary" fontStyle="italic">
                No bank details provided yet.
              </Typography>
            )}
          </ProfileCard>
        </Box>
      </Box>

      <EditContactModal
        open={activeModal === 'contact'}
        profile={profile}
        onClose={() => setActiveModal(null)}
        onSave={(data) => handleSave('contact', data)}
      />
      <EditMaritalStatusModal
        open={activeModal === 'marital'}
        profile={profile}
        onClose={() => setActiveModal(null)}
        onSave={(data) => handleSave('marital', data)}
      />
      <EditIdentityDocumentModal
        open={activeModal === 'identity'}
        profile={profile}
        onClose={() => setActiveModal(null)}
        onSave={(data) => handleSave('identity', data)}
      />
      <EditMailingAddressModal
        open={activeModal === 'mailing'}
        profile={profile}
        onClose={() => setActiveModal(null)}
        onSave={(data) => handleSave('mailing', data)}
      />
      <EditBankDetailsModal
        open={activeModal === 'bank'}
        profile={profile}
        onClose={() => setActiveModal(null)}
        onSave={(data) => handleSave('bank', data)}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
