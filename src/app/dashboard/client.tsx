"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";

import {
  checkBackendHealth,
  getAutopilotSettings,
  listAutopilotRuns,
  listApplications,
  listJobs,
  matchJob,
  runAutopilotNow,
  scrapeJobs,
  submitApplication,
  updateAutopilotSettings,
  type AutopilotRunLogItem,
  type JobScrapePayload,
  type MatchResult,
} from "@/lib/api";

type JobItem = {
  id?: string;
  job_title: string;
  company: string;
  location?: string | null;
  application_url: string;
  posted_date?: string | null;
  is_internship?: boolean;
  is_paid?: boolean | null;
  is_legit?: boolean;
  requires_candidate_payment?: boolean;
  compensation_summary?: string | null;
  safety_notes?: string[];
};

type ApplicationItem = {
  id: string;
  status: string;
  mode: string;
  created_at: string;
  application_url?: string | null;
};

type Props = {
  initialJobs: JobItem[];
  initialApplications: ApplicationItem[];
};

type MatchScores = Record<string, MatchResult>;

export default function DashboardClient({ initialJobs, initialApplications }: Props) {
  const { getToken } = useAuth();
  const [jobs, setJobs] = useState(initialJobs || []);
  const [applications, setApplications] = useState(initialApplications || []);
  const [greenhouseInput, setGreenhouseInput] = useState("");
  const [leverInput, setLeverInput] = useState("");
  const [keywordInput, setKeywordInput] = useState("intern");
  const [scrapeStatus, setScrapeStatus] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [autopilotEnabled, setAutopilotEnabled] = useState(false);
  const [autopilotAutoSubmit, setAutopilotAutoSubmit] = useState(false);
  const [autopilotPaidOnly, setAutopilotPaidOnly] = useState(true);
  const [autopilotLegitOnly, setAutopilotLegitOnly] = useState(true);
  const [autopilotMaxPerDay, setAutopilotMaxPerDay] = useState(5);
  const [autopilotRuns, setAutopilotRuns] = useState<AutopilotRunLogItem[]>([]);
  const [autopilotStatus, setAutopilotStatus] = useState<string | null>(null);
  const [matchScores, setMatchScores] = useState<MatchScores>({});

  const jobCount = jobs.length;
  const applicationCount = applications.length;
  const paidCount = jobs.filter((job) => job.is_paid === true).length;

  const refreshData = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      return;
    }
    const [nextJobs, nextApps] = await Promise.all([listJobs(token), listApplications(token)]);
    setJobs(nextJobs || []);
    setApplications(nextApps || []);
  }, [getToken]);

  const refreshAutopilotData = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      return;
    }

    const [settings, runs] = await Promise.all([
      getAutopilotSettings(token),
      listAutopilotRuns(token, 10),
    ]);

    if (settings) {
      setAutopilotEnabled(settings.enabled);
      setAutopilotAutoSubmit(settings.auto_submit);
      setAutopilotPaidOnly(settings.paid_only);
      setAutopilotLegitOnly(settings.legit_only);
      setAutopilotMaxPerDay(settings.max_applications_per_day);
      setGreenhouseInput((settings.greenhouse_companies || []).join(", "));
      setLeverInput((settings.lever_companies || []).join(", "));
      setKeywordInput((settings.title_keywords || ["intern"]).join(", "));
    }

    setAutopilotRuns(runs || []);
  }, [getToken]);

  useEffect(() => {
    const id = setInterval(() => {
      refreshData();
    }, 30000);
    return () => clearInterval(id);
  }, [refreshData]);

  useEffect(() => {
    const start = setTimeout(() => {
      void refreshAutopilotData();
    }, 0);
    const id = setInterval(() => {
      void refreshAutopilotData();
    }, 60000);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, [refreshAutopilotData]);

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      const ok = await checkBackendHealth();
      if (mounted) {
        setBackendOnline(ok);
      }
    };

    void checkHealth();
    const id = setInterval(() => {
      void checkHealth();
    }, 45000);

    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  const scrapePayload = useMemo<JobScrapePayload>(() => {
    return {
      greenhouse_companies: greenhouseInput
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      lever_companies: leverInput
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      title_keywords: keywordInput
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      limit_per_company: 25,
    };
  }, [greenhouseInput, keywordInput, leverInput]);

  const autopilotPayload = useMemo(
    () => ({
      enabled: autopilotEnabled,
      auto_submit: autopilotAutoSubmit,
      paid_only: autopilotPaidOnly,
      legit_only: autopilotLegitOnly,
      max_applications_per_day: autopilotMaxPerDay,
      limit_per_company: 25,
      greenhouse_companies: scrapePayload.greenhouse_companies,
      lever_companies: scrapePayload.lever_companies,
      title_keywords: scrapePayload.title_keywords,
    }),
    [
      autopilotAutoSubmit,
      autopilotEnabled,
      autopilotLegitOnly,
      autopilotMaxPerDay,
      autopilotPaidOnly,
      scrapePayload.greenhouse_companies,
      scrapePayload.lever_companies,
      scrapePayload.title_keywords,
    ],
  );

  const handleScrape = async () => {
    const token = await getToken();
    if (!token) {
      return;
    }
    setScrapeStatus("Running...");
    const result = await scrapeJobs(token, scrapePayload);
    if (!result) {
      setScrapeStatus("Scrape failed.");
      return;
    }
    setScrapeStatus(`Inserted ${result.inserted}, updated ${result.updated}.`);
    await refreshData();
  };

  const handleQueue = async (jobId: string | undefined, autoSubmit: boolean) => {
    if (!jobId) {
      setActionStatus("This role cannot be queued because it is missing a vetted job ID.");
      return;
    }

    const token = await getToken();
    if (!token) {
      return;
    }

    const result = await submitApplication(token, jobId, autoSubmit);
    if (!result) {
      setActionStatus("Application was blocked by safety policy.");
      return;
    }

    setActionStatus(autoSubmit ? "Paid internship queued for auto-submit." : "Job queued for human review.");
    await refreshData();
  };

  const handleMatch = async (jobId: string) => {
    const token = await getToken();
    if (!token) {
      return;
    }
    const result = await matchJob(token, jobId);
    if (!result) {
      return;
    }
    setMatchScores((prev) => ({ ...prev, [jobId]: result }));
  };

  const handleSaveAutopilot = async () => {
    const token = await getToken();
    if (!token) {
      return;
    }

    setAutopilotStatus("Saving autopilot settings...");
    const result = await updateAutopilotSettings(token, autopilotPayload);
    if (!result) {
      setAutopilotStatus("Failed to save autopilot settings.");
      return;
    }

    setAutopilotStatus("Autopilot settings saved.");
    await refreshAutopilotData();
  };

  const handleRunAutopilotNow = async () => {
    const token = await getToken();
    if (!token) {
      return;
    }

    setAutopilotStatus("Queueing autopilot run...");
    const result = await runAutopilotNow(token);
    if (!result) {
      setAutopilotStatus("Failed to queue autopilot run.");
      return;
    }

    setAutopilotStatus(`Autopilot run queued: ${result.task_id}`);
    await refreshAutopilotData();
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Autopilot (runs when you are offline)
            </p>
            <p className="text-sm text-slate-700">
              Configure always-on scraping and application queueing. Run the backend + Celery workers on a cloud server for true 24/7 automation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleSaveAutopilot}
              className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
            >
              Save autopilot
            </button>
            <button
              onClick={handleRunAutopilotNow}
              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
            >
              Run now
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
            <input
              type="checkbox"
              checked={autopilotEnabled}
              onChange={(event) => setAutopilotEnabled(event.target.checked)}
            />
            Enabled
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
            <input
              type="checkbox"
              checked={autopilotAutoSubmit}
              onChange={(event) => setAutopilotAutoSubmit(event.target.checked)}
            />
            Auto-submit paid
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
            <input
              type="checkbox"
              checked={autopilotPaidOnly}
              onChange={(event) => setAutopilotPaidOnly(event.target.checked)}
            />
            Paid only
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
            <input
              type="checkbox"
              checked={autopilotLegitOnly}
              onChange={(event) => setAutopilotLegitOnly(event.target.checked)}
            />
            Legit only
          </label>
        </div>

        <div className="mt-3 flex max-w-sm items-center gap-2 rounded-xl border border-slate-200 p-3">
          <label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
            Max applications/day
          </label>
          <input
            type="number"
            min={1}
            max={50}
            value={autopilotMaxPerDay}
            onChange={(event) => setAutopilotMaxPerDay(Number(event.target.value || 1))}
            className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-sm"
          />
        </div>

        {autopilotStatus ? <p className="mt-3 text-xs text-slate-600">{autopilotStatus}</p> : null}

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Recent autopilot runs</p>
          <div className="mt-2 grid gap-2">
            {autopilotRuns.length === 0 ? (
              <p className="text-xs text-slate-500">No autopilot runs yet.</p>
            ) : (
              autopilotRuns.map((run) => (
                <div key={run.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                    {run.trigger} · {run.status}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    seen {run.jobs_seen} · qualified {run.jobs_qualified} · queued {run.applications_queued}
                  </p>
                  <p className="text-xs text-slate-500">{new Date(run.started_at).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Safety policy
            </p>
            <p className="text-sm text-slate-700">
              Only legitimate internships are shown. Pay-to-apply roles are blocked. Paid internships are prioritized.
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Backend status: {backendOnline ? "connected" : "disconnected"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Greenhouse slugs
            </label>
            <input
              value={greenhouseInput}
              onChange={(event) => setGreenhouseInput(event.target.value)}
              placeholder="openai, spotify"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Lever slugs
            </label>
            <input
              value={leverInput}
              onChange={(event) => setLeverInput(event.target.value)}
              placeholder="stripe, notion"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Title keywords
            </label>
            <input
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="intern, paid"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={handleScrape}
            className="rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
          >
            Refresh internships
          </button>
          {scrapeStatus ? <p className="text-xs text-slate-600">{scrapeStatus}</p> : null}
          {actionStatus ? <p className="text-xs text-slate-600">{actionStatus}</p> : null}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Safe internships
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{jobCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Paid internships
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{paidCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Queued</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{applicationCount}</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Paid-first internships</h2>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              {jobCount} listings
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {jobs.length === 0 ? (
              <p className="text-sm text-slate-500">No jobs indexed yet.</p>
            ) : (
              jobs.map((job) => (
                <div
                  key={`${job.id || job.application_url}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{job.job_title}</p>
                      <p className="text-xs text-slate-500">
                        {job.company} · {job.location || "Remote"}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {job.compensation_summary || "Compensation not available"}
                      </p>
                    </div>
                    {job.id && matchScores[job.id] ? (
                      <div className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                        {matchScores[job.id].match_score}
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <a
                      className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600"
                      href={job.application_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View posting
                    </a>
                    <button
                      onClick={() => handleQueue(job.id, false)}
                      className="rounded-full border border-slate-300 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
                    >
                      Queue review
                    </button>
                    <button
                      onClick={() => handleQueue(job.id, true)}
                      disabled={job.is_paid !== true}
                      className="rounded-full bg-slate-900 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white"
                    >
                      Auto-submit
                    </button>
                    {job.id ? (
                      <button
                        onClick={() => {
                          if (job.id) {
                            handleMatch(job.id);
                          }
                        }}
                        className="rounded-full border border-slate-900 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-900"
                      >
                        Score match
                      </button>
                    ) : null}
                  </div>
                  {job.safety_notes && job.safety_notes.length > 0 ? (
                    <p className="mt-2 text-xs text-slate-500">{job.safety_notes[0]}</p>
                  ) : null}
                  {job.id && matchScores[job.id] ? (
                    <p className="mt-2 text-xs text-slate-500">
                      {matchScores[job.id].reasoning}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Application queue</h2>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              {applicationCount} items
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            {applications.length === 0 ? (
              <p className="text-sm text-slate-500">No applications queued yet.</p>
            ) : (
              applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    {app.mode === "auto" ? "auto-submit" : app.mode}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{app.status}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(app.created_at).toLocaleString()}
                  </p>
                  {app.application_url ? (
                    <a
                      className="mt-2 inline-flex text-xs font-semibold uppercase tracking-[0.2em] text-slate-500"
                      href={app.application_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open posting
                    </a>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
