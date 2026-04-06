"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";

export type CoachMessage = { role: "user" | "model"; text: string };

const MODEL_ID = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

export async function coachReply(history: CoachMessage[]) {
  const safe = history
    .filter((m) => m.text?.trim())
    .slice(-12)
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 2000),
    }));

  if (safe.length === 0) {
    return {
      ok: false as const,
      text: "Send a message to continue.",
    };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return {
      ok: false as const,
      text: "GEMINI_API_KEY is not set. Check your .env file.",
    };
  }

  try {
    const system = `You are the AI recovery coach for the DopaGain app. Be empathetic, hopeful, and practical about gambling addiction recovery and dopamine management.
Reply in English. Never encourage gambling. Do not give medical diagnoses; suggest professional support when appropriate.
Keep answers short and clear (at most 4 short paragraphs).`;

    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({
      model: MODEL_ID,
      systemInstruction: system,
    });

    const transcript = safe
      .map((m) =>
        m.role === "user" ? `User: ${m.text}` : `Coach: ${m.text}`
      )
      .join("\n");

    const result = await model.generateContent(
      `${transcript}\n\nAs the coach, write your next supportive reply in English:`
    );
    const text = result.response.text().trim();
    return {
      ok: true as const,
      text: text || "Could not generate a reply right now; try again in a moment.",
    };
  } catch {
    return {
      ok: false as const,
      text: "The coach is unavailable. Check your API key and model name, then try again.",
    };
  }
}
