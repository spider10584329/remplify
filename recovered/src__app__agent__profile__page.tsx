'use client';

import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { PersonalInformationTab } from '@/components/agent/profile/PersonalInformationTab';
import { ProfessionalInformationTab } from '@/components/agent/profile/ProfessionalInformationTab';
import { MissionPreferencesTab } from '@/components/agent/profile/MissionPreferencesTab';
import { NotificationPreferencesTab } from '@/components/agent/profile/NotificationPreferencesTab';
import { SecurityTab } from '@/components/agent/profile/SecurityTab';

const PROFILE_TABS = [
  { id: 'personal', label: 'Personal information', alert: true },
  { id: 'professional', label: 'Professional information', alert: true },
  { id: 'missions', label: 'Mission preferences', alert: true },
  { id: 'notifications', label: 'Notification preferences', alert: true },
  { id: 'security', label: 'Security', alert: false },
] as const;

type ProfileTabId = (typeof PROFILE_TABS)[number]['id'];

export default function AgentProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('personal');
  const [username, setUsername] = useState('');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const user = JSON.parse(userData);
        setUsername(user.username || '');
      } catch {
        setUsername('');
      }
    }
  }, []);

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
        onChange={(_, value) => setActiveTab(value)}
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
                {tab.alert && (
                  <ErrorOutlineIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                )}
                <span>{tab.label}</span>
              </Stack>
            }
          />
        ))}
      </Tabs>

      <Box>
        {activeTab === 'personal' && <PersonalInformationTab username={username || 'Not specified'} />}
        {activeTab === 'professional' && <ProfessionalInformationTab />}
        {activeTab === 'missions' && <MissionPreferencesTab />}
        {activeTab === 'notifications' && <NotificationPreferencesTab />}
        {activeTab === 'security' && <SecurityTab />}
      </Box>
    </Box>
  );
}
