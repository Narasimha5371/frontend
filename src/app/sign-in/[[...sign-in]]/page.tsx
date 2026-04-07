import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  const hasClerkKeys = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
  );

  if (!hasClerkKeys) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-slate-900 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
            Auth setup required
          </p>
          <h1 className="mt-2 text-2xl font-semibold">Clerk keys are missing</h1>
          <p className="mt-3 text-sm text-slate-700">
            Create <code>.env.local</code> in <code>frontend</code> with
            <code> NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code>,
            then restart <code>npm run dev</code>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <SignIn />
    </div>
  );
}
