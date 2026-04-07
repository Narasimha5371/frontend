import { auth, currentUser } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";

import DashboardClient from "./client";
import { listApplications, listJobs } from "@/lib/api";

export default async function DashboardPage() {
  const { userId, getToken } = await auth();
  const user = await currentUser();
  if (!userId) {
    redirect("/sign-in");
  }

  const token = await getToken();
  if (!token) {
    redirect("/sign-in");
  }

  const [jobs, applications] = await Promise.all([
    listJobs(token),
    listApplications(token),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Internship Agent</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Hello, {user?.firstName || "candidate"}</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-700">
            This dashboard only surfaces legitimate internships, blocks pay-to-apply roles, and prioritizes paid opportunities for faster and safer applications.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600"
            >
              Home
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600"
            >
              Profile
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
            >
              Dashboard
            </Link>
          </div>
        </header>

        <DashboardClient initialJobs={jobs} initialApplications={applications} />
      </div>
    </div>
  );
}
