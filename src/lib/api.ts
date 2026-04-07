const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type JobScrapePayload = {
  greenhouse_companies: string[];
  lever_companies: string[];
  title_keywords: string[];
  limit_per_company: number;
};

export type JobScrapeResult = {
  inserted: number;
  updated: number;
  total_seen: number;
};

export type MatchResult = {
  match_score: number;
  reasoning: string;
};

export type CandidateProfilePayload = Record<string, unknown>;

export type AutopilotSettings = {
  id: string;
  user_id: string;
  enabled: boolean;
  auto_submit: boolean;
  paid_only: boolean;
  legit_only: boolean;
  max_applications_per_day: number;
  limit_per_company: number;
  greenhouse_companies: string[];
  lever_companies: string[];
  title_keywords: string[];
  created_at: string;
  updated_at: string;
};

export type AutopilotSettingsUpdate = {
  enabled: boolean;
  auto_submit: boolean;
  paid_only: boolean;
  legit_only: boolean;
  max_applications_per_day: number;
  limit_per_company: number;
  greenhouse_companies: string[];
  lever_companies: string[];
  title_keywords: string[];
};

export type AutopilotRunLogItem = {
  id: string;
  user_id: string;
  trigger: string;
  status: string;
  jobs_seen: number;
  jobs_qualified: number;
  applications_queued: number;
  message?: string | null;
  details_json?: Record<string, unknown> | null;
  started_at: string;
  completed_at?: string | null;
};

async function apiFetch(path: string, token: string, init?: RequestInit) {
  const headers = new Headers(init?.headers || {});
  headers.set("Authorization", `Bearer ${token}`);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });

    return response;
  } catch {
    // Normalize network failures into an HTTP-like response so callers can
    // handle backend downtime without throwing in the UI.
    return new Response(
      JSON.stringify({ detail: "Backend unavailable. Please try again." }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}

export async function listJobs(token: string) {
  const params = new URLSearchParams({
    limit: "18",
    paid_only: "true",
  });

  const response = await apiFetch(`/jobs?${params.toString()}`, token);
  if (!response.ok) {
    return [];
  }
  return response.json();
}

export async function listApplications(token: string) {
  const response = await apiFetch("/applications?limit=12", token);
  if (!response.ok) {
    return [];
  }
  return response.json();
}

export async function scrapeJobs(token: string, payload: JobScrapePayload): Promise<JobScrapeResult | null> {
  const response = await apiFetch("/jobs/scrape", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function submitApplication(token: string, jobId: string, autoSubmit: boolean) {
  const response = await apiFetch("/applications/submit", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ job_id: jobId, auto_submit: autoSubmit }),
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function matchJob(token: string, jobId: string): Promise<MatchResult | null> {
  const response = await apiFetch(`/match/job/${jobId}`, token);
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function fetchProfile(token: string) {
  const response = await apiFetch("/resume/latest", token);
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function updateProfile(token: string, payload: CandidateProfilePayload) {
  const response = await apiFetch("/resume/latest", token, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function getAutopilotSettings(token: string): Promise<AutopilotSettings | null> {
  const response = await apiFetch("/autopilot/settings", token);
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function updateAutopilotSettings(
  token: string,
  payload: AutopilotSettingsUpdate,
): Promise<AutopilotSettings | null> {
  const response = await apiFetch("/autopilot/settings", token, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function runAutopilotNow(token: string): Promise<{ task_id: string; status: string } | null> {
  const response = await apiFetch("/autopilot/run-now", token, {
    method: "POST",
  });
  if (!response.ok) {
    return null;
  }
  return response.json();
}

export async function listAutopilotRuns(token: string, limit = 20): Promise<AutopilotRunLogItem[]> {
  const response = await apiFetch(`/autopilot/runs?limit=${limit}`, token);
  if (!response.ok) {
    return [];
  }
  return response.json();
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`, { cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}
