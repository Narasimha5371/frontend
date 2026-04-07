"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";

import { fetchProfile, updateProfile } from "@/lib/api";

export default function ProfileClient() {
  const { getToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [profileJson, setProfileJson] = useState<string>("");
  const [status, setStatus] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const token = await getToken();
      if (!token || !mounted) {
        return;
      }

      const profile = await fetchProfile(token);
      if (!mounted) {
        return;
      }

      if (!profile) {
        setProfileJson("");
        setStatus("Unable to load profile right now.");
        return;
      }

      setProfileJson(JSON.stringify(profile, null, 2));
      setStatus(null);
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [getToken]);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const selectedFile = fileInputRef.current?.files?.[0];
    if (!selectedFile) {
      setUploadStatus("Select a PDF file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    const token = await getToken();
    if (!token) {
      setUploadStatus("Session expired. Please sign in again.");
      return;
    }

    setUploadStatus("Uploading...");

    const response = await fetch("/api/proxy/resume-upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      let detail = "Upload failed.";
      const rawBody = await response.text();

      if (rawBody) {
        try {
          const payload = JSON.parse(rawBody) as { detail?: unknown };
          if (typeof payload.detail === "string" && payload.detail.trim()) {
            detail = `Upload failed: ${payload.detail}`;
          } else {
            detail = `Upload failed: ${rawBody}`;
          }
        } catch {
          detail = `Upload failed: ${rawBody}`;
        }
      }

      setUploadStatus(detail);
      return;
    }

    const data = await response.json();
    setProfileJson(JSON.stringify(data, null, 2));
    setUploadStatus("Resume parsed.");
  };

  const handleSave = async () => {
    const token = await getToken();
    if (!token) {
      setStatus("Session expired. Please sign in again.");
      return;
    }

    if (!profileJson.trim()) {
      setStatus("Upload resume first.");
      return;
    }

    try {
      const payload = JSON.parse(profileJson);
      setStatus("Saving...");
      const updated = await updateProfile(token, payload);
      if (!updated) {
        setStatus("Save failed. Try uploading again.");
        return;
      }
      setProfileJson(JSON.stringify(updated, null, 2));
      setStatus("Saved.");
    } catch {
      setStatus("Invalid JSON.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Upload resume</h2>
        <p className="text-sm text-slate-500">
          Upload a PDF to refresh your structured profile.
        </p>
        <form onSubmit={handleUpload} className="mt-4 flex flex-col gap-3">
          <input
            ref={fileInputRef}
            name="file"
            type="file"
            accept="application/pdf"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            className="w-fit rounded-full bg-slate-900 px-6 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white"
          >
            Parse resume
          </button>
        </form>
        {uploadStatus ? (
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            {uploadStatus}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Profile JSON</h2>
        <p className="text-sm text-slate-500">
          Review or edit your extracted profile before submitting applications.
        </p>
        <textarea
          value={profileJson}
          onChange={(event) => setProfileJson(event.target.value)}
          className="mt-4 min-h-[320px] w-full rounded-xl border border-slate-200 p-4 font-mono text-xs"
          placeholder="No profile yet. Upload a resume first."
        />
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-full border border-slate-300 px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700"
          >
            Save changes
          </button>
          {status ? (
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              {status}
            </span>
          ) : null}
        </div>
      </section>
    </div>
  );
}
