export interface SquadMember {
  id: string;
  fullName: string;
  role: 'Captain' | 'Vice-Captain' | 'Forward' | 'Midfielder' | 'Defender' | 'Goalkeeper' | 'Squad Player';
  jerseyNumber?: number;
  email: string;
  phoneNumber: string;
  joinedDate: string;
  status: 'Active' | 'Inactive';
}

export interface Team {
  id: string;
  name: string;
  location: string;
  sport: 'Football' | 'Futsal' | 'Cricket' | 'Badminton' | 'Basketball' | 'Volleyball';
  manager: {
    id: string;
    name: string;
    email: string;
    phone: string;
    joinedDate: string;
  };
  membersCount: number;
  matchesPlayed: number;
  winsCount: number;
  status: 'Active' | 'Suspended' | 'Inactive';
  bio: string;
  initials: string;
  logoUrl?: string | null;
  createdAt: string;
  suspensionDetails?: {
    suspendedAt: string;
    suspendedBy: string;
    reason: string;
    duration: string;
    notes?: string;
  };
  squad: SquadMember[];
}

export interface TeamReport {
  id: string;
  reportNumber: string;
  teamId: string;
  teamName: string;
  reportedBy: string;
  reporterRole: string;
  reason: 'Misleading information' | 'Roster eligibility dispute' | 'Unsportsmanlike conduct' | 'Inactive / Forfeit' | 'Harassment' | 'Other Concern';
  details: string;
  receivedDate: string;
  status: 'Open' | 'In Review' | 'Resolved' | 'Dismissed';
  severity: 'Low' | 'Medium' | 'High';
  resolutionNotes?: string;
}
