export type SportType = 'CRICKET' | 'FOOTBALL' | 'FUTSAL' | 'BADMINTON' | 'BASKETBALL' | 'VOLLEYBALL';

export type TournamentFormat = 'KNOCKOUT_SINGLE' | 'ROUND_ROBIN' | 'GROUP_AND_KNOCKOUT';

export type TournamentStatus =
  | 'DRAFT'
  | 'OPEN_FOR_REGISTRATION'
  | 'REGISTRATION_CLOSED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

export type TournamentReportReason =
  | 'RULES_VIOLATION'
  | 'ORGANIZER_MISCONDUCT'
  | 'SCHEDULE_FRAUD'
  | 'PRIZE_DISPUTE'
  | 'INAPPROPRIATE_CONTENT'
  | 'OTHER';

export type TournamentReportStatus =
  | 'PENDING'
  | 'INVESTIGATING'
  | 'RESOLVED'
  | 'DISMISSED';

export interface AdminTournament {
  id: string;
  tournamentName: string;
  sportType: SportType;
  tournamentFormat: TournamentFormat;
  tournamentStatus: TournamentStatus;
  organizerId: string;
  organizer?: {
    id: string;
    fullName?: string;
    displayName?: string;
    email: string;
    phoneNumber?: string | null;
  };
  venueId?: string | null;
  venue?: {
    id: string;
    venueName: string;
    city: string;
    hourlyBaseRate?: number;
  } | null;
  city?: string | null;
  minParticipatingTeams: number;
  maxParticipatingTeams: number;
  confirmedTeamsCount?: number;
  registeredTeamsCount?: number;
  registrationFee: number;
  prizePool?: string | null;
  startDate: string;
  /** HH:MM in Sri Lanka time. */
  startTime?: string | null;
  endDate: string;
  registrationDeadline?: string | null;
  description?: string | null;
  rules?: string | null;
  bannerImageUrl?: string | null;
  registrations?: Array<{ id: string; registrationStatus: 'PAYMENT_PENDING' | 'CONFIRMED' | 'DISQUALIFIED'; team?: { id: string; teamName: string } }>;
  createdAt: string;
}

export interface AdminTournamentReport {
  id: string;
  reportNumber: string;
  tournamentId: string;
  tournament?: {
    id: string;
    tournamentName: string;
    sportType: SportType;
  };
  reporterId: string;
  reporter?: {
    id: string;
    fullName?: string;
    displayName?: string;
    email: string;
  };
  reason: TournamentReportReason;
  description: string;
  status: TournamentReportStatus;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  adminResolutionNotes?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface AdminOrganizerApplication {
  id: string;
  userId: string;
  user?: {
    id: string;
    fullName?: string;
    displayName?: string;
    email: string;
    city?: string;
  };
  requestedRole: 'organizer' | 'TOURNAMENT_ORGANIZER' | 'TEAM_MANAGER';
  organization: string;
  experience: string;
  sports?: string[];
  city?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminFeedback?: string | null;
  createdAt: string;
  updatedAt?: string;
}

