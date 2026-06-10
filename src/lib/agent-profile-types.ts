import type { ContactFormValues } from '@/components/agent/profile/EditContactInformationDialog';
import type { MailingAddressDetails } from '@/components/agent/profile/EditMailingAddressDialog';
import type { BankDetails } from '@/components/agent/profile/EditBankDetailsDialog';
import type { IdentityDocumentDetails } from '@/components/agent/profile/EditIdentityDocumentDialog';
import type { TrainingDetails } from '@/components/agent/profile/EditTrainingDialog';

export const ATTACHMENT_CATEGORIES = {
  IDENTITY_FRONT: 'identity_front',
  IDENTITY_BACK: 'identity_back',
  TRAINING_DIPLOMA: 'training_diploma',
} as const;

export type AttachmentCategory =
  (typeof ATTACHMENT_CATEGORIES)[keyof typeof ATTACHMENT_CATEGORIES];

export interface StoredFilePayload {
  fileName: string;
  mimeType: string;
  base64: string;
}

export interface AgentProfileData {
  username: string;
  contact: ContactFormValues;
  mailing: MailingAddressDetails;
  bank: BankDetails;
  identity: IdentityDocumentDetails;
  training: TrainingDetails;
  situation: string;
  notificationPrefs: Record<string, string[]>;
  avatar: {
    mimeType: string | null;
    hasAvatar: boolean;
  };
}

export interface AgentProfileUpdatePayload {
  contact?: ContactFormValues;
  mailing?: MailingAddressDetails;
  bank?: BankDetails;
  identity?: IdentityDocumentDetails & {
    frontFile?: StoredFilePayload | null;
    backFile?: StoredFilePayload | null;
  };
  training?: TrainingDetails & {
    diplomaFile?: StoredFilePayload | null;
  };
  situation?: string;
  notificationPrefs?: Record<string, string[]>;
  avatar?: StoredFilePayload | null;
}

export function emptyAgentProfile(username = ''): AgentProfileData {
  return {
    username,
    contact: {
      lastName: '',
      firstName: '',
      email: '',
      phone: '',
    },
    mailing: {
      number: '',
      street: '',
      city: '',
      postalCode: '',
      country: '',
    },
    bank: { iban: '', bic: '' },
    identity: { frontFileName: null, backFileName: null },
    training: { trainingName: '', hasDegree: true, diplomaFileName: null },
    situation: 'temporary_worker',
    notificationPrefs: {},
    avatar: { mimeType: null, hasAvatar: false },
  };
}
