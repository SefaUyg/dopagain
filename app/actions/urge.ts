"use server";

import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { Task } from "@/lib/models/Task";
import { UrgeLog } from "@/lib/models/UrgeLog";
import { ensureGuestUser, serializeUser } from "@/lib/guest-user";
import { getGeminiModel, extractJsonObject } from "@/lib/gemini";
import { applyStreakOnSuccess } from "@/lib/streak";

type UrgePayload = {
  title: string;
  description: string;
  verificationCode: string;
  durationMinutes?: number;
};

const FALLBACK: UrgePayload = {
  title: "5-minute breath and posture reset",
  description:
    "Stand tall and relax your shoulders. Breathe in through your nose for 4 seconds, hold for 4, exhale through your mouth for 6. Repeat 5 times. When you are done, enter the confirmation code below.",
  verificationCode: "DOPA7",
  durationMinutes: 5,
};

function levelFromXp(xp: number): number {
  return Math.max(1, 1 + Math.floor(xp / 250));
}

export async function generateUrgeTask(mood: string) {
  const user = await ensureGuestUser();
  await connectDB();

  const log = await UrgeLog.create({
    userId: user._id,
    mood: mood.trim() || "not specified",
    resolved: false,
  });

  let payload: UrgePayload = FALLBACK;

  try {
    const model = getGeminiModel();
    const prompt = `You are a recovery coach for gambling addiction. The user is feeling an urge right now.
Mood / note: "${mood.trim() || "not specified"}"

Respond with ONLY a valid JSON object (no markdown, no extra text). Fields:
- title: short title (English)
- description: a concrete, safe task they can finish in about 5 minutes (English, 2–4 sentences). Prefer healthy dopamine: movement, breathing, a short walk, drinking water, light stretching.
- verificationCode: exactly 5 characters, uppercase letters and digits only (example format: A3K9Z)
- durationMinutes: number, default 5

Do not suggest gambling, betting, games of chance, or risky financial behavior.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = extractJsonObject<UrgePayload>(text);
    if (
      parsed &&
      typeof parsed.title === "string" &&
      typeof parsed.description === "string" &&
      typeof parsed.verificationCode === "string"
    ) {
      payload = {
        title: parsed.title.slice(0, 200),
        description: parsed.description.slice(0, 3500),
        verificationCode: parsed.verificationCode
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 12) || FALLBACK.verificationCode,
        durationMinutes: Math.min(
          120,
          Math.max(1, Number(parsed.durationMinutes) || 5)
        ),
      };
    }
  } catch {
    payload = FALLBACK;
  }

  const task = await Task.create({
    userId: user._id,
    title: payload.title,
    description: payload.description,
    verificationCode: payload.verificationCode,
    durationMinutes: payload.durationMinutes ?? 5,
    status: "pending",
    source: "gemini",
  });

  log.aiTaskSummary = payload.title;
  log.taskId = task._id;
  await log.save();

  return {
    taskId: task._id.toString(),
    title: task.title,
    description: task.description,
    verificationCode: task.verificationCode,
    durationMinutes: task.durationMinutes,
  };
}

export async function completeUrgeTask(taskId: string, code: string) {
  const user = await ensureGuestUser();
  await connectDB();

  if (!mongoose.isValidObjectId(taskId)) {
    return { ok: false as const, error: "Invalid task." };
  }

  const task = await Task.findOne({
    _id: taskId,
    userId: user._id,
    status: "pending",
  }).exec();

  if (!task) {
    return { ok: false as const, error: "Task not found or already completed." };
  }

  const normalized = code.trim().toUpperCase();
  if (normalized !== task.verificationCode) {
    return { ok: false as const, error: "Confirmation code does not match. Try again." };
  }

  task.status = "completed";
  await task.save();

  await UrgeLog.updateMany(
    { userId: user._id, taskId: task._id },
    { $set: { resolved: true } }
  );

  user.xp += 100;
  user.level = levelFromXp(user.xp);
  applyStreakOnSuccess(user);
  await user.save();

  return { ok: true as const, user: serializeUser(user) };
}
