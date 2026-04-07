import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";

import ProfileClient from "./client";

export default async function ProfilePage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Internship Agent</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">Profile</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-700">
            Upload and maintain your resume profile so each vetted internship application is accurate.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600"
            >
              Dashboard
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
            >
              Profile
            </Link>
          </div>
        </header>

        <ProfileClient />
      </div>
    </div>
  );
}
