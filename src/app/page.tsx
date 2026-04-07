import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <main className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Internship Agent</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              Minimal internship search. Safer applications.
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              The platform filters to legitimate internships, blocks pay-to-apply posts, and prioritizes paid roles. You stay in control of every application.
            </p>
          </div>

          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Only internship listings are shown.</li>
            <li>Listings with candidate payment requirements are blocked.</li>
            <li>Paid internships are ranked first for faster decisions.</li>
          </ul>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/sign-in"
              className="inline-flex h-10 items-center justify-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex h-10 items-center justify-center rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-700"
            >
              Create account
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center rounded-full border border-slate-900 px-5 text-sm font-semibold text-slate-900"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
