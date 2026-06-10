import { AgentProfile } from '@prisma/client';
import { AgentProfileData, emptyAgentProfile } from '@/lib/agent-profile';

export function mapProfileFromDb(record: AgentProfile | null): AgentProfileData {
  if (!record) {
    return emptyAgentProfile();
  }

  return {
    lastName: record.last_name,
    firstName: record.first_name,
    email: record.email,
    phone: record.phone,
    dateOfBirth: record.date_of_birth
      ? record.date_of_birth.toISOString().slice(0, 10)
      : null,
    placeOfBirth: record.place_of_birth,
    socialSecurityNumber: record.social_security_number,
    mainResidenceAddress: record.main_residence_address,
    bankDetails: record.bank_details,
    identityDocumentAdded: record.identity_document_added === 1,
  };
}
