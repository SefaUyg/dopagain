import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { connectDB } from "./mongodb";
import { User, type UserDocument } from "./models/User";

const COOKIE = "dopagain_guest";
const MAX_AGE = 60 * 60 * 24 * 400;

function levelFromXp(xp: number): number {
  return Math.max(1, 1 + Math.floor(xp / 250));
}

export async function ensureGuestUser(): Promise<UserDocument> {
  await connectDB();
  const jar = cookies();
  let guestId = jar.get(COOKIE)?.value;
  if (!guestId) {
    guestId = randomUUID();
    jar.set(COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: MAX_AGE,
    });
  }

  let user = await User.findOne({ guestId }).exec();
  if (!user) {
    user = await User.create({
      guestId,
      xp: 0,
      level: 1,
      streakDays: 0,
      moneyNotBetTotal: 0,
      dailyAvoidedAmount: 0,
    });
  } else {
    const computed = levelFromXp(user.xp);
    if (user.level !== computed) {
      user.level = computed;
      await user.save();
    }
  }
  return user;
}

export function serializeUser(user: UserDocument) {
  return {
    id: user._id.toString(),
    guestId: user.guestId,
    displayName: user.displayName ?? "",
    xp: user.xp,
    level: user.level,
    streakDays: user.streakDays,
    lastStreakDate: user.lastStreakDate?.toISOString() ?? null,
    moneyNotBetTotal: user.moneyNotBetTotal,
    dailyAvoidedAmount: user.dailyAvoidedAmount,
  };
}

export type SerializedUser = ReturnType<typeof serializeUser>;
