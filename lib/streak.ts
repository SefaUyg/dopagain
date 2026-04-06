import type { UserDocument } from "./models/User";

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Updates streak when a task is completed without gambling (UTC calendar day). */
export function applyStreakOnSuccess(user: UserDocument, now = new Date()): void {
  const today = startOfUtcDay(now);
  const last = user.lastStreakDate
    ? startOfUtcDay(new Date(user.lastStreakDate))
    : null;

  if (last === today) {
    return;
  }

  if (last === null) {
    user.streakDays = 1;
  } else if (last === today - 86400000) {
    user.streakDays += 1;
  } else {
    user.streakDays = 1;
  }

  user.lastStreakDate = now;
}
