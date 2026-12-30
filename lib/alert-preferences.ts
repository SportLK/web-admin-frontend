const STORAGE_KEY = 'sportlk_admin_notification_prefs';

export interface AlertPreferences {
  roleApplications: boolean;
  contentReports: boolean;
  tournamentAlerts: boolean;
}

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  roleApplications: true,
  contentReports: true,
  tournamentAlerts: true,
};

export function readAlertPreferences(): AlertPreferences {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { ...DEFAULT_ALERT_PREFERENCES, ...saved };
  } catch {
    return DEFAULT_ALERT_PREFERENCES;
  }
}

export function saveAlertPreferences(preferences: AlertPreferences) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}

/** Whether anything the admin chose to be alerted about is waiting. */
export function hasPendingAlerts(
  waiting: { pendingApplications: number; openReports: number; openTournamentReports?: number },
  preferences: AlertPreferences,
): boolean {
  const tournamentReports = waiting.openTournamentReports ?? 0;
  return (
    (preferences.roleApplications && waiting.pendingApplications > 0) ||
    (preferences.contentReports && waiting.openReports - tournamentReports > 0) ||
    (preferences.tournamentAlerts && tournamentReports > 0)
  );
}
