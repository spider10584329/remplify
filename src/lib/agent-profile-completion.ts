import { formatBankDetailsDisplay } from '@/components/agent/profile/EditBankDetailsDialog';
import { formatMailingAddress } from '@/components/agent/profile/EditMailingAddressDialog';
import { hasIdentityDocument } from '@/components/agent/profile/EditIdentityDocumentDialog';
import { isTrainingComplete } from '@/components/agent/profile/EditTrainingDialog';
import type { AgentProfileData } from '@/lib/agent-profile-types';

export const NOTIFICATION_ROW_IDS = [
  'new-mission',
  'urgent-mission',
  'accepted',
  'rejected',
  'cancellation',
  'contract',
  'reminder',
] as const;

export const REQUIRED_NOTIFICATION_ROW_IDS = [
  'new-mission',
  'urgent-mission',
  'accepted',
  'rejected',
  'cancellation',
  'contract',
] as const;

const DEFAULT_NOTIFICATION_PREFS: Record<string, string[]> = {
  accepted: ['email', 'sms'],
  dismissed: ['email', 'sms'],
  invitation: ['email', 'sms'],
  reminder: ['email', 'sms'],
  substitution: ['email', 'sms'],
};

export function isContactComplete(profile: AgentProfileData) {
  const { contact } = profile;
  return Boolean(
    contact.firstName.trim() &&
      contact.lastName.trim() &&
      contact.email.trim() &&
      contact.phone.trim()
  );
}

export function isPersonalTabComplete(profile: AgentProfileData) {
  return (
    isContactComplete(profile) &&
    hasIdentityDocument(profile.identity) &&
    Boolean(formatMailingAddress(profile.mailing)) &&
    Boolean(formatBankDetailsDisplay(profile.bank))
  );
}

export function isProfessionalTabComplete(profile: AgentProfileData) {
  return isTrainingComplete(profile.training);
}

export function getMergedNotificationPrefs(profile: AgentProfileData) {
  return { ...DEFAULT_NOTIFICATION_PREFS, ...profile.notificationPrefs };
}

export function isNotificationRowComplete(channels: string[] | undefined) {
  return (channels?.length ?? 0) > 0;
}

export function isNotificationsTabComplete(profile: AgentProfileData) {
  const prefs = getMergedNotificationPrefs(profile);
  return REQUIRED_NOTIFICATION_ROW_IDS.every((id) => isNotificationRowComplete(prefs[id]));
}

export function getProfileAlertCount(profile: AgentProfileData) {
  let count = 0;
  if (!isPersonalTabComplete(profile)) count += 1;
  if (!isProfessionalTabComplete(profile)) count += 1;
  if (!isNotificationsTabComplete(profile)) count += 1;
  return count;
}

export function isAgentRegistrationComplete(profile: AgentProfileData) {
  return getProfileAlertCount(profile) === 0;
}

export type ProfileTabId = 'personal' | 'professional' | 'notifications' | 'security';

export function getTabIncompleteState(
  profile: AgentProfileData,
  loading: boolean
): Record<ProfileTabId, boolean> {
  if (loading) {
    return {
      personal: false,
      professional: false,
      notifications: false,
      security: false,
    };
  }

  return {
    personal: !isPersonalTabComplete(profile),
    professional: !isProfessionalTabComplete(profile),
    notifications: !isNotificationsTabComplete(profile),
    security: false,
  };
}
