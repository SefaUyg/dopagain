"use server";

import { connectDB } from "@/lib/mongodb";
import { ensureGuestUser, serializeUser } from "@/lib/guest-user";

export async function refreshDashboardUser() {
  const user = await ensureGuestUser();
  return serializeUser(user);
}

export async function updateDailyAvoidedAmount(amount: number) {
  const user = await ensureGuestUser();
  await connectDB();
  const safe = Math.max(0, Math.min(amount, 1_000_000));
  user.dailyAvoidedAmount = safe;
  await user.save();
  return serializeUser(user);
}

export async function addMoneyNotBet(delta: number) {
  const user = await ensureGuestUser();
  await connectDB();
  const safe = Math.max(0, delta);
  user.moneyNotBetTotal += safe;
  await user.save();
  return serializeUser(user);
}
