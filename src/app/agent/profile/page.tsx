'use client';

import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Alert from '@mui/material/Alert';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { PersonalInformationTab } from '@/components/agent/profile/PersonalInformationTab';
import { ProfessionalInformationTab } from '@/components/agent/profile/ProfessionalInformationTab';
import { NotificationPreferencesTab } from '@/components/agent/profile/NotificationPreferencesTab';
import { SecurityTab } from '@/components/agent/profile/SecurityTab';
import { useAgentProfile } from '@/contexts/AgentProfileContext';
import { getTabIncompleteState, type ProfileTabId } from '@/lib/agent-profile-completion';

const PROFILE_TABS: { id: ProfileTabId; label: string }[] = [
  { id: 'personal', label: 'Personal information' },
  { id: 'professional', label: 'Professional information' },
  { id: 'notifications', label: 'Notification preferences' },
  { id: 'security', label: 'Security' },
];

export default function AgentProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('personal');

  return <ProfilePageContent activeTab={activeTab} onTabChange={setActiveTab} />;
}

function ProfilePageContent({
  activeTab,
  onTabChange,
}: {
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
}) {
  const { profile, loading, error } = useAgentProfile();

  const tabIncomplete = useMemo(
    () => getTabIncompleteState(profile, loading),
    [profile, loading]
  );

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
          My profile
        </Typography>
        <Typography variant="body2" sx={{ color: 'info.main', fontWeight: 500 }}>
          I view and manage the details related to my account.
        </Typography>
      </Stack>

      <Divider sx={{ mb: 2, borderColor: 'grey.300' }} />

      <Tabs
        value={activeTab}
        onChange={(_, value) => onTabChange(value)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          minHeight: 48,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '0.875rem',
            minHeight: 48,
            color: 'text.secondary',
            alignItems: 'center',
            flexDirection: 'row',
            gap: 0.75,
          },
          '& .Mui-selected': {
            color: 'primary.main',
            fontWeight: 700,
          },
          '& .MuiTabs-indicator': {
            height: 3,
            borderRadius: '3px 3px 0 0',
          },
        }}
      >
        {PROFILE_TABS.map((tab) => (
          <Tab
            key={tab.id}
            value={tab.id}
            label={
              <Stack direction="row" alignItems="center" spacing={0.75}>
                {tabIncomplete[tab.id] && (
                  <ErrorOutlineIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                )}
                <span>{tab.label}</span>
              </Stack>
            }
          />
        ))}
      </Tabs>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {activeTab === 'personal' && <PersonalInformationTab />}
      {activeTab === 'professional' && <ProfessionalInformationTab />}
      {activeTab === 'notifications' && <NotificationPreferencesTab />}
      {activeTab === 'security' && <SecurityTab />}
    </Box>
  );
}
