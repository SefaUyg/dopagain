import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { ensureGuestUser, serializeUser } from "@/lib/guest-user";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await ensureGuestUser();
  return <DashboardClient initialUser={serializeUser(user)} />;
}
