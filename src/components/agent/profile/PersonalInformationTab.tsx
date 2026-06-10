'use client';

import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Link from '@mui/material/Link';
import CircularProgress from '@mui/material/CircularProgress';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { ProfileCard, ProfileField } from './shared';
import { EditContactInformationDialog, ContactFormValues } from './EditContactInformationDialog';
import { EditMailingAddressDialog, formatMailingAddress } from './EditMailingAddressDialog';
import { EditBankDetailsDialog, formatBankDetailsDisplay } from './EditBankDetailsDialog';
import { EditIdentityDocumentDialog, hasIdentityDocument } from './EditIdentityDocumentDialog';
import { useAgentProfile } from '@/contexts/AgentProfileContext';
import { fetchWithAuth } from '@/lib/api-client';
import { compressImageForAvatar } from '@/lib/file-encoding';
import type { AgentProfileData } from '@/lib/agent-profile-types';
import { isContactComplete } from '@/lib/agent-profile-completion';

function getDisplayHeading(profile: AgentProfileData) {
  const full = [profile.contact.firstName, profile.contact.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  if (full) {
    return full;
  }
  return profile.username || 'Not specified';
}

function formatPhoneDisplay(phone: string) {
  return phone.trim() || 'Not specified';
}

function formatEmailDisplay(email: string) {
  return email.trim() || 'Not specified';
}

const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const AVATAR_MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function PersonalInformationTab() {
  const { profile, loading, saving, saveProfile, saveAvatar } = useAgentProfile();
  const [editContactOpen, setEditContactOpen] = useState(false);
  const [editMailingOpen, setEditMailingOpen] = useState(false);
  const [editBankOpen, setEditBankOpen] = useState(false);
  const [editIdentityOpen, setEditIdentityOpen] = useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const mailingAddressDisplay = formatMailingAddress(profile.mailing);
  const bankDetailsDisplay = formatBankDetailsDisplay(profile.bank);
  const identityDocumentAdded = hasIdentityDocument(profile.identity);

  const avatarSrc = avatarPreviewUrl ?? undefined;

  useEffect(() => {
    if (!profile.avatar.hasAvatar) {
      setAvatarPreviewUrl((prev) => {
        if (prev?.startsWith('blob:')) {
          URL.revokeObjectURL(prev);
        }
        return null;
      });
      return;
    }

    let cancelled = false;

    fetchWithAuth(`/api/agent/profile/avatar?v=${avatarVersion}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load avatar');
        }
        return response.blob();
      })
      .then((blob) => {
        if (cancelled) {
          return;
        }
        const objectUrl = URL.createObjectURL(blob);
        setAvatarPreviewUrl((prev) => {
          if (prev?.startsWith('blob:')) {
            URL.revokeObjectURL(prev);
          }
          return objectUrl;
        });
      })
      .catch(() => {
        if (!cancelled) {
          setAvatarPreviewUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [profile.avatar.hasAvatar, avatarVersion]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const handleSaveContact = async (values: ContactFormValues) => {
    await saveProfile({ contact: values });
  };

  const handleSaveMailing = async (mailing: typeof profile.mailing) => {
    await saveProfile({ mailing });
  };

  const handleSaveBank = async (bank: typeof profile.bank) => {
    await saveProfile({ bank });
  };

  const handleSaveIdentity = async (identity: typeof profile.identity) => {
    await saveProfile({
      identity: {
        frontFileName: identity.frontFileName,
        backFileName: identity.backFileName,
        frontFile: identity.frontFile ?? undefined,
        backFile: identity.backFile ?? undefined,
      },
    });
  };

  const handleAvatarSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      window.alert('Please select an image file (JPG, PNG, WebP, or GIF).');
      return;
    }

    if (file.size > AVATAR_MAX_SIZE_BYTES) {
      window.alert('Image size must not exceed 5 MB.');
      return;
    }

    try {
      const compressed = await compressImageForAvatar(file);
      const saved = await saveAvatar(compressed);
      if (saved) {
        setAvatarVersion((v) => v + 1);
      } else {
        window.alert('Failed to save avatar. Please sign in again and retry.');
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Failed to upload the selected image.');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(280px, 1fr) 1fr 1fr',
          },
          gridTemplateRows: {
            xs: 'auto',
            md: '1fr 1fr',
          },
          alignItems: 'stretch',
          opacity: saving ? 0.7 : 1,
          pointerEvents: saving ? 'none' : 'auto',
        }}
      >
        <Box
          sx={{
            gridColumn: { xs: '1', md: '1' },
            gridRow: { xs: 'auto', md: '1 / 3' },
            minHeight: { md: 0 },
          }}
        >
          <ProfileCard
            title="Contact"
            status={isContactComplete(profile) ? 'completed' : 'incomplete'}
            sx={{ height: '100%' }}
            onEditClick={() => setEditContactOpen(true)}
          >
            <Stack alignItems="center" spacing={1.5} sx={{ height: '100%' }}>
              <input
                ref={avatarInputRef}
                type="file"
                accept={AVATAR_ACCEPT}
                hidden
                onChange={handleAvatarSelect}
              />
              <Avatar
                src={avatarSrc ?? undefined}
                sx={{
                  width: 120,
                  height: 120,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                }}
              >
                {!avatarSrc && <PersonOutlineIcon sx={{ fontSize: 64 }} />}
              </Avatar>
              <Link
                component="button"
                type="button"
                underline="hover"
                variant="body2"
                sx={{
                  color: 'info.main',
                  fontWeight: 600,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  font: 'inherit',
                  p: 0,
                }}
                onClick={() => avatarInputRef.current?.click()}
              >
                Edit the photo
              </Link>
              <Typography variant="h6" fontWeight={700} sx={{ mt: 1 }}>
                {getDisplayHeading(profile)}
              </Typography>
              <Box sx={{ width: '100%', mt: 1 }}>
                <ProfileField
                  icon={<PhoneOutlinedIcon fontSize="small" />}
                  label="Mobile phone:"
                  value={formatPhoneDisplay(profile.contact.phone)}
                />
                <ProfileField
                  icon={<EmailOutlinedIcon fontSize="small" />}
                  label="User Email:"
                  value={formatEmailDisplay(profile.contact.email)}
                />
              </Box>
            </Stack>
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '2' }, gridRow: { xs: 'auto', md: '1' } }}>
          <ProfileCard
            title="Identity document"
            status={identityDocumentAdded ? 'completed' : 'incomplete'}
            sx={{ height: '100%' }}
            onEditClick={() => setEditIdentityOpen(true)}
          >
            <Typography
              variant="body2"
              sx={{
                color: identityDocumentAdded ? 'text.primary' : 'warning.dark',
                fontStyle: 'italic',
              }}
            >
              {identityDocumentAdded
                ? 'Identity document has been added.'
                : 'You have not added your identity document.'}
            </Typography>
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '2 / 4' }, gridRow: { xs: 'auto', md: '2' } }}>
          <ProfileCard
            title="Mailing address"
            status={mailingAddressDisplay ? 'completed' : 'incomplete'}
            sx={{ height: '100%' }}
            onEditClick={() => setEditMailingOpen(true)}
          >
            <ProfileField
              icon={<PlaceOutlinedIcon fontSize="small" />}
              label="Main residence address:"
              value={mailingAddressDisplay || 'Not specified'}
            />
          </ProfileCard>
        </Box>

        <Box sx={{ gridColumn: { xs: '1', md: '3' }, gridRow: { xs: 'auto', md: '1' } }}>
          <ProfileCard
            title="Bank details"
            status={bankDetailsDisplay ? 'completed' : 'incomplete'}
            sx={{ height: '100%' }}
            onEditClick={() => setEditBankOpen(true)}
          >
            <Typography
              variant="body2"
              color={bankDetailsDisplay ? 'text.primary' : 'text.secondary'}
              fontStyle={bankDetailsDisplay ? 'normal' : 'italic'}
            >
              {bankDetailsDisplay || 'No bank details provided yet.'}
            </Typography>
          </ProfileCard>
        </Box>
      </Box>

      <EditContactInformationDialog
        open={editContactOpen}
        initialValues={profile.contact}
        onClose={() => setEditContactOpen(false)}
        onSave={handleSaveContact}
      />

      <EditMailingAddressDialog
        open={editMailingOpen}
        initialDetails={profile.mailing}
        onClose={() => setEditMailingOpen(false)}
        onSave={handleSaveMailing}
      />

      <EditBankDetailsDialog
        open={editBankOpen}
        initialDetails={profile.bank}
        onClose={() => setEditBankOpen(false)}
        onSave={handleSaveBank}
      />

      <EditIdentityDocumentDialog
        open={editIdentityOpen}
        initialDetails={profile.identity}
        onClose={() => setEditIdentityOpen(false)}
        onSave={handleSaveIdentity}
      />
    </>
  );
}
