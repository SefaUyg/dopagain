"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  MessageCircleHeart,
  Wallet,
  Flame,
  Send,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { SerializedUser } from "@/lib/guest-user";
import { generateUrgeTask, completeUrgeTask } from "@/app/actions/urge";
import { coachReply, type CoachMessage } from "@/app/actions/coach";
import {
  updateDailyAvoidedAmount,
  refreshDashboardUser,
} from "@/app/actions/dashboard";

type ActiveTask = {
  taskId: string;
  title: string;
  description: string;
  verificationCode: string;
  durationMinutes: number;
};

const GOALS = [
  {
    label: "MacBook Air (M4) payment plan",
    total: 45000,
    icon: "💻",
  },
  {
    label: "Flight training savings",
    total: 350000,
    icon: "✈️",
  },
  {
    label: "6-month emergency fund",
    total: 90000,
    icon: "🛡️",
  },
];

function formatTry(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function xpToNext(level: number, xp: number) {
  const nextThreshold = level * 250;
  return Math.max(0, nextThreshold - xp);
}

function xpProgressInLevel(level: number, xp: number) {
  const start = (level - 1) * 250;
  const span = xp - start;
  return Math.min(100, Math.max(0, (span / 250) * 100));
}

type Props = { initialUser: SerializedUser };

export function DashboardClient({ initialUser }: Props) {
  const [user, setUser] = useState(initialUser);
  const [mood, setMood] = useState("");
  const [activeTask, setActiveTask] = useState<ActiveTask | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [urgeError, setUrgeError] = useState<string | null>(null);
  const [coachInput, setCoachInput] = useState("");
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([
    {
      role: "model",
      text: "Hi — I am here with you. How are you feeling today? Share a few words if you like, and we will pick one small, safe next step together.",
    },
  ]);
  const [dailyInput, setDailyInput] = useState(
    String(initialUser.dailyAvoidedAmount || 0)
  );
  const [tick, setTick] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const liveTotal = useMemo(() => {
    const base = user.moneyNotBetTotal;
    const daily = user.dailyAvoidedAmount;
    const perSecond = daily / 86400;
    return base + perSecond * tick;
  }, [user.moneyNotBetTotal, user.dailyAvoidedAmount, tick]);

  const onGenerateTask = () => {
    setUrgeError(null);
    startTransition(async () => {
      try {
        const t = await generateUrgeTask(mood);
        setActiveTask(t);
        setCodeInput("");
      } catch {
        setUrgeError(
          "Could not create a task. Check your MongoDB connection and GEMINI_API_KEY."
        );
      }
    });
  };

  const onCompleteTask = () => {
    if (!activeTask) return;
    setUrgeError(null);
    startTransition(async () => {
      const res = await completeUrgeTask(activeTask.taskId, codeInput);
      if (!res.ok) {
        setUrgeError(res.error);
        return;
      }
      setUser(res.user);
      setActiveTask(null);
      setCodeInput("");
    });
  };

  const onCoachSend = () => {
    const text = coachInput.trim();
    if (!text) return;
    const next: CoachMessage[] = [...coachMessages, { role: "user", text }];
    setCoachMessages(next);
    setCoachInput("");
    startTransition(async () => {
      const reply = await coachReply(next);
      setCoachMessages((m) => [
        ...m,
        { role: "model", text: reply.text },
      ]);
    });
  };

  const persistDaily = useCallback(() => {
    const n = Number(dailyInput.replace(",", ".")) || 0;
    startTransition(async () => {
      const u = await updateDailyAvoidedAmount(n);
      setUser(u);
    });
  }, [dailyInput]);

  const refreshUser = () => {
    startTransition(async () => {
      const u = await refreshDashboardUser();
      setUser(u);
      setDailyInput(String(u.dailyAvoidedAmount || 0));
    });
  };

  const nextXp = xpToNext(user.level, user.xp);
  const progress = xpProgressInLevel(user.level, user.xp);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col gap-6 px-4 pb-16 pt-8 sm:max-w-2xl lg:max-w-5xl lg:px-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-indigo-300/80">
            DopaGain
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Gambling Recovery
          </h1>
          <p className="mt-1 max-w-xl text-sm text-slate-400">
            Healthy dopamine in the urge moment, financial freedom, and streak tracking — all
            on one screen.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshUser}
          className="mt-2 inline-flex items-center justify-center self-start rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-slate-300 transition hover:bg-white/10 sm:mt-0"
        >
          Refresh data
        </button>
      </header>

      {/* Emergency */}
      <GlassPanel glow="indigo" className="overflow-hidden">
        <div className="relative px-5 py-8 text-center sm:px-8">
          <motion.div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(99,102,241,0.35),transparent_55%)]"
            animate={{ opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <p className="relative text-sm text-indigo-100/90">
            When an urge hits — tap here
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onGenerateTask}
            disabled={pending}
            className="relative mx-auto mt-5 flex min-h-[120px] w-full max-w-sm items-center justify-center rounded-2xl border border-indigo-400/40 bg-gradient-to-b from-indigo-500/90 to-indigo-700/90 px-6 py-5 text-lg font-semibold text-white shadow-[0_0_40px_rgba(99,102,241,0.45)] transition hover:shadow-[0_0_52px_rgba(99,102,241,0.55)] disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="h-6 w-6" aria-hidden />
                I Feel an Urge
              </span>
            )}
          </motion.button>
          <label className="relative mt-6 block text-left text-xs text-slate-400">
            Optional: how you feel (the AI tailors the task)
            <textarea
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              rows={2}
              placeholder="e.g. restless, bored, stressed..."
              className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-400/50 focus:outline-none focus:ring-1 focus:ring-indigo-400/40"
            />
          </label>

          <AnimatePresence>
            {urgeError && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="relative mt-4 flex items-start gap-2 rounded-xl border border-dopa-coral/30 bg-dopa-coral/10 px-3 py-2 text-left text-sm text-rose-100"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-dopa-coral" />
                {urgeError}
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {activeTask && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="relative mt-6 space-y-4 rounded-xl border border-white/10 bg-black/25 p-4 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-indigo-200/80">
                      ~{activeTask.durationMinutes} min · healthy dopamine
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-white">
                      {activeTask.title}
                    </h2>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  {activeTask.description}
                </p>
                <p className="text-xs text-slate-500">
                  When you finish, enter the confirmation code exactly as shown.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Confirmation code"
                    className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm tracking-widest text-white placeholder:text-slate-600 focus:border-dopa-emerald/50 focus:outline-none focus:ring-1 focus:ring-dopa-emerald/30 sm:max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={onCompleteTask}
                    disabled={pending}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-dopa-emerald/90 px-4 py-2 text-sm font-medium text-slate-950 shadow-lg shadow-emerald-900/30 transition hover:bg-dopa-emerald disabled:opacity-50"
                  >
                    {pending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    I finished
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassPanel>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coach */}
        <GlassPanel glow="emerald" className="lg:col-span-2">
          <div className="flex flex-col gap-3 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-dopa-emerald">
              <MessageCircleHeart className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">
                AI Recovery Coach
              </h2>
            </div>
            <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-white/5 bg-black/20 p-3 text-sm">
              {coachMessages.map((m, i) => (
                <div
                  key={`${i}-${m.role}`}
                  className={`rounded-lg px-3 py-2 ${
                    m.role === "user"
                      ? "ml-6 bg-indigo-500/15 text-slate-100"
                      : "mr-6 bg-white/5 text-slate-200"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={coachInput}
                onChange={(e) => setCoachInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onCoachSend();
                  }
                }}
                placeholder="How are you doing today..."
                className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-dopa-emerald/40 focus:outline-none focus:ring-1 focus:ring-dopa-emerald/25"
              />
              <button
                type="button"
                onClick={onCoachSend}
                disabled={pending}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-dopa-emerald/40 bg-dopa-emerald/15 px-4 py-2 text-sm font-medium text-dopa-emerald transition hover:bg-dopa-emerald/25 disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send
              </button>
            </div>
          </div>
        </GlassPanel>

        {/* Streak */}
        <GlassPanel glow="coral">
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-amber-200/90">
              <Flame className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Streak & Level</h2>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Current streak
              </p>
              <p className="mt-1 text-4xl font-semibold tabular-nums text-white">
                {user.streakDays}
                <span className="ml-1 text-lg font-normal text-slate-400">
                  days
                </span>
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Each completed task +100 XP. Streak updates by UTC calendar day.
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Level {user.level}</span>
                <span className="text-slate-500">{user.xp} XP</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-dopa-emerald"
                  initial={false}
                  animate={{ width: `${progress}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                About {nextXp} XP until the next level.
              </p>
            </div>
          </div>
        </GlassPanel>
      </div>

      {/* Finance */}
      <GlassPanel glow="emerald">
        <div className="space-y-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-dopa-emerald">
            <Wallet className="h-5 w-5" />
            <h2 className="text-lg font-semibold text-white">
              Financial Freedom Tracker
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            Money you did not put toward gambling (daily rate plus saved total). See how
            close you are to the goals below.
          </p>
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-transparent to-emerald-500/10 p-6 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
              Estimated savings (live)
            </p>
            <motion.p
              key={Math.round(liveTotal / 10)}
              initial={{ opacity: 0.85, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2 font-mono text-3xl font-semibold tracking-tight text-white sm:text-4xl"
            >
              {formatTry(liveTotal)}
            </motion.p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 text-left text-xs text-slate-400">
              Daily amount not spent on gambling (TRY)
              <input
                type="number"
                min={0}
                value={dailyInput}
                onChange={(e) => setDailyInput(e.target.value)}
                onBlur={persistDaily}
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm text-white focus:border-indigo-400/50 focus:outline-none focus:ring-1 focus:ring-indigo-400/30"
              />
            </label>
            <button
              type="button"
              onClick={persistDaily}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10"
            >
              Save
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {GOALS.map((g) => {
              const pct = Math.min(100, (liveTotal / g.total) * 100);
              return (
                <div
                  key={g.label}
                  className="rounded-xl border border-white/10 bg-black/20 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl" aria-hidden>
                      {g.icon}
                    </span>
                    <span className="text-xs text-slate-500">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-100">
                    {g.label}
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-dopa-emerald"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Target: {formatTry(g.total)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </GlassPanel>
    </div>
  );
}
