'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AgentProfileData, AgentProfileUpdatePayload } from '@/lib/agent-profile-types';
import { emptyAgentProfile } from '@/lib/agent-profile-types';
import { fetchWithAuth, getAuthHeaders } from '@/lib/api-client';
import type { CompressedImagePayload } from '@/lib/file-encoding';

interface AgentProfileContextValue {
  profile: AgentProfileData;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveProfile: (payload: AgentProfileUpdatePayload) => Promise<boolean>;
  saveAvatar: (avatar: CompressedImagePayload) => Promise<boolean>;
  setLocalProfile: (updater: (prev: AgentProfileData) => AgentProfileData) => void;
}

const AgentProfileContext = createContext<AgentProfileContextValue | null>(null);

export function AgentProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<AgentProfileData>(emptyAgentProfile());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchWithAuth('/api/agent/profile');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to load profile');
      }
      setProfile(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveProfile = useCallback(async (payload: AgentProfileUpdatePayload) => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetchWithAuth('/api/agent/profile', {
        method: 'PUT',
        headers: getAuthHeaders('application/json'),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to save profile');
      }
      setProfile(data.profile);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const saveAvatar = useCallback(async (avatar: CompressedImagePayload) => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetchWithAuth('/api/agent/profile/avatar', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        body: JSON.stringify(avatar),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message ?? 'Failed to save avatar');
      }
      setProfile(data.profile);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save avatar');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const setLocalProfile = useCallback((updater: (prev: AgentProfileData) => AgentProfileData) => {
    setProfile(updater);
  }, []);

  const value = useMemo(
    () => ({
      profile,
      loading,
      saving,
      error,
      refresh,
      saveProfile,
      saveAvatar,
      setLocalProfile,
    }),
    [profile, loading, saving, error, refresh, saveProfile, saveAvatar, setLocalProfile]
  );

  return <AgentProfileContext.Provider value={value}>{children}</AgentProfileContext.Provider>;
}

export function useAgentProfile() {
  const context = useContext(AgentProfileContext);
  if (!context) {
    throw new Error('useAgentProfile must be used within AgentProfileProvider');
  }
  return context;
}
