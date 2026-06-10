export const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'on_leave'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const OFFER_STATUSES = ['open', 'closed', 'filled'] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];

export const OFFER_VISIBILITY = ['public', 'invite_only'] as const;
export type OfferVisibility = (typeof OFFER_VISIBILITY)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'declined'] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const BID_STATUSES = ['pending', 'shortlisted', 'rejected', 'selected'] as const;
export type BidStatus = (typeof BID_STATUSES)[number];

export const SUBSTITUTION_STATUSES = ['planned', 'active', 'completed'] as const;
export type SubstitutionStatus = (typeof SUBSTITUTION_STATUSES)[number];

export type WorkforceEmployee = {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
};

export function formatEmployeeName(
  username: string,
  firstName: string | null | undefined,
  lastName: string | null | undefined
) {
  const parts = [firstName?.trim(), lastName?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : username;
}

export function formatOfferPeriod(start: Date | string, end: Date | string) {
  const s = new Date(start);
  const e = new Date(end);
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  return `${s.toLocaleDateString('en-GB', opts)} – ${e.toLocaleDateString('en-GB', opts)}`;
}

export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDateOnlyString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export type EmployeeProfileFormDefaults = {
  jobListing: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressNumber: string;
  addressStreet: string;
  addressCity: string;
  addressPostalCode: string;
  addressCountry: string;
  bankIban: string;
  bankBic: string;
  situation: string;
  trainingName: string;
  hasDegree: boolean;
};

export function profileToFormDefaults(
  profile: {
    jobListing?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    mailing?: {
      number?: string | null;
      street?: string | null;
      city?: string | null;
      postalCode?: string | null;
      country?: string | null;
    };
    bank?: { iban?: string | null; bic?: string | null };
    situation?: string | null;
    trainingName?: string | null;
    hasDegree?: boolean | null;
  } | null
): EmployeeProfileFormDefaults {
  return {
    jobListing: profile?.jobListing ?? '',
    firstName: profile?.firstName ?? '',
    lastName: profile?.lastName ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
    addressNumber: profile?.mailing?.number ?? '',
    addressStreet: profile?.mailing?.street ?? '',
    addressCity: profile?.mailing?.city ?? '',
    addressPostalCode: profile?.mailing?.postalCode ?? '',
    addressCountry: profile?.mailing?.country ?? '',
    bankIban: profile?.bank?.iban ?? '',
    bankBic: profile?.bank?.bic ?? '',
    situation: profile?.situation ?? 'temporary_worker',
    trainingName: profile?.trainingName ?? '',
    hasDegree: profile?.hasDegree ?? true,
  };
}
