import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";

export default async function DashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role === "super_admin") redirect("/admin");
  if (profile.role === "organizer") redirect("/organizer");
  redirect("/participant");
}
