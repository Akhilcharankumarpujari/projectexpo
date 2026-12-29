const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;
const UTR_REGEX = /^\d{12}$/;
const TEAM_NAME_REGEX = /^[A-Za-z0-9\s\-&'.]+$/;
const VALID_YEARS = new Set(['1st Year', '2nd Year', '3rd Year', '4th Year']);

export const DUPLICATE_TEAM_NAME_MESSAGE =
  'This team name is already registered. Please choose another name. If you already completed payment, do not pay again—go back to Step 1, change only the team name, and resubmit with the same screenshot and UTR.';

const cleanStr = (val) => (typeof val === 'string' ? val.trim() : '');

export const cleanTeamName = (val) =>
  typeof val === 'string' ? val.trim().replace(/\s+/g, ' ') : '';

export const normalizeTeamName = (val) => cleanTeamName(val).toLowerCase();

export const validateTeamName = (rawName) => {
  const teamName = cleanTeamName(rawName);
  const teamNameNormalized = teamName.toLowerCase();

  if (!teamName || teamName.length < 3) {
    return {
      isValid: false,
      teamName,
      teamNameNormalized,
      message: 'Team name must be at least 3 characters.',
    };
  }

  if (teamName.length > 50) {
    return {
      isValid: false,
      teamName,
      teamNameNormalized,
      message: 'Team name must be 50 characters or fewer.',
    };
  }

  if (!TEAM_NAME_REGEX.test(teamName)) {
    return {
      isValid: false,
      teamName,
      teamNameNormalized,
      message: "Team name can only contain letters, numbers, spaces, and - & ' .",
    };
  }

  return {
    isValid: true,
    teamName,
    teamNameNormalized,
    message: 'Team name is valid.',
  };
};

export const validateRegistrationPayload = ({
  teamName,
  totalMembers,
  teamLead,
  teammates,
  transactionId,
}) => {
  const errors = [];

  const teamNameCheck = validateTeamName(teamName);
  if (!teamNameCheck.isValid) {
    errors.push(teamNameCheck.message);
  }

  const parsedMembers = Number(totalMembers);
  if (!Number.isInteger(parsedMembers) || parsedMembers < 1 || parsedMembers > 4) {
    errors.push('Total members must be an integer between 1 and 4.');
  }

  if (!teamLead || typeof teamLead !== 'object') {
    errors.push('Team lead details are required.');
  }

  const lead = {
    name: cleanStr(teamLead?.name),
    rollNo: cleanStr(teamLead?.rollNo).toUpperCase(),
    email: cleanStr(teamLead?.email).toLowerCase(),
    phone: cleanStr(teamLead?.phone).replace(/\D/g, ''),
    year: cleanStr(teamLead?.year),
    collegeName: cleanStr(teamLead?.collegeName),
  };

  if (!lead.name || lead.name.length < 2) errors.push('Team Lead full name is required.');
  if (!lead.rollNo || lead.rollNo.length < 3) errors.push('Team Lead roll number is required.');
  if (!EMAIL_REGEX.test(lead.email)) errors.push('Team Lead email address is invalid.');
  if (!PHONE_REGEX.test(lead.phone)) errors.push('Team Lead phone number must be 10 digits.');
  if (!VALID_YEARS.has(lead.year)) errors.push('Team Lead year of study is invalid.');
  if (!lead.collegeName || lead.collegeName.length < 2) errors.push('Team Lead college name is required.');

  const expectedTeammates = Number.isInteger(parsedMembers) ? Math.max(0, parsedMembers - 1) : 0;
  const rawTeammates = Array.isArray(teammates) ? teammates : [];

  if (rawTeammates.length !== expectedTeammates) {
    errors.push(`Expected ${expectedTeammates} teammate(s) for a team of ${parsedMembers}.`);
  }

  const cleanedTeammates = rawTeammates.slice(0, expectedTeammates).map((member, index) => {
    const memberNum = index + 2;
    const cleaned = {
      name: cleanStr(member?.name),
      phone: cleanStr(member?.phone).replace(/\D/g, ''),
      email: cleanStr(member?.email).toLowerCase(),
      year: cleanStr(member?.year),
      collegeName: cleanStr(member?.collegeName),
    };

    if (!cleaned.name || cleaned.name.length < 2) {
      errors.push(`Member ${memberNum} full name is required.`);
    }
    if (!PHONE_REGEX.test(cleaned.phone)) {
      errors.push(`Member ${memberNum} phone number must be 10 digits.`);
    }
    if (!EMAIL_REGEX.test(cleaned.email)) {
      errors.push(`Member ${memberNum} email address is invalid.`);
    }
    if (!VALID_YEARS.has(cleaned.year)) {
      errors.push(`Member ${memberNum} year of study is invalid.`);
    }
    if (!cleaned.collegeName || cleaned.collegeName.length < 2) {
      errors.push(`Member ${memberNum} college name is required.`);
    }

    return cleaned;
  });

  const cleanedUtr = cleanStr(transactionId).replace(/\D/g, '');
  if (!UTR_REGEX.test(cleanedUtr)) {
    errors.push('Transaction ID (UTR) must be exactly 12 digits.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      teamName: teamNameCheck.teamName,
      teamNameNormalized: teamNameCheck.teamNameNormalized,
      totalMembers: parsedMembers,
      teamLead: lead,
      teammates: cleanedTeammates,
      transactionId: cleanedUtr,
    },
  };
};
