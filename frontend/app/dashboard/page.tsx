'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import LogoutButton from '@/components/LogoutButtton';
import './dashboard.css';

type Project = { id: string; name: string; description: string; status: string };

async function api(path = '', init?: RequestInit) {
  const res = await fetch(`/api/projects${path}`, init);
  if (res.status === 401) window.location.assign('/login');
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data?.detail === 'string' ? data.detail : 'Something went wrong. Try again.');
  return data;
}

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [log, setLog] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const current = projects?.find((p) => p.id === selected);
  const running = projects?.some((p) => p.status === 'generating') ?? false;

  const load = useCallback(
    () => api().then((d) => setProjects(d.projects)).catch((e) => setError(e.message)),
    [],
  );

  useEffect(() => {
    load();
    queueMicrotask(() => {
      try {
        const idea = sessionStorage.getItem('devcanvas-idea');
        if (idea) setDescription(idea);
      } catch {}
    });
  }, [load]);

  // Poll status and log while anything is generating
  useEffect(() => {
    let live = true;
    const tick = () => {
      if (selected) api(`/${selected}/log`).then((d) => { if (live) setLog(d.log); }).catch(() => {});
      if (running) load();
    };
    tick();
    const timer = running ? setInterval(tick, 3000) : undefined;
    return () => { live = false; clearInterval(timer); };
  }, [selected, running, load]);

  const open = (id: string | null) => { setSelected(id); setLog(''); setError(''); setConfirming(false); };

  async function act(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await work(); } catch (e) { setError((e as Error).message); }
    await load();
    setBusy(false);
  }

  function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !description.trim()) return setError('Add a name and a description.');
    act(async () => {
      const p = await api('', { method: 'POST', body: JSON.stringify({ name, description }) });
      try { sessionStorage.removeItem('devcanvas-idea'); } catch {}
      setName('');
      setDescription('');
      open(p.id);
    });
  }

  return (
    <div className="db">
      <aside className="db-side">
        <Link href="/" className="db-brand">DevCanvas</Link>
        <button className="db-new" onClick={() => open(null)}>New project</button>
        <nav aria-label="Your projects">
          {projects === null && <p>Loading…</p>}
          {projects?.length === 0 && <p>No projects yet.</p>}
          {projects?.map((p) => (
            <button key={p.id} aria-current={p.id === selected} onClick={() => open(p.id)}>
              <span>{p.name}</span>
              <small data-status={p.status}>{p.status}</small>
            </button>
          ))}
        </nav>
        <LogoutButton />
      </aside>

      <main className="db-main">
        {error && <p className="db-error" role="alert">{error}</p>}
        {!current ? (
          <form onSubmit={create}>
            <h1>What should the team build?</h1>
            <label>Project name
              <input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>Description
              <textarea rows={8} value={description} maxLength={8000} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <button className="db-primary" disabled={busy}>Create project</button>
          </form>
        ) : (
          <>
            <h1>{current.name}</h1>
            <p className="db-desc">{current.description}</p>
            <p role="status">Status: <b data-status={current.status}>{current.status}</b></p>
            <div className="db-actions">
              <button className="db-primary" disabled={busy || current.status === 'generating'}
                onClick={() => act(async () => { await api(`/${current.id}/generate`, { method: 'POST' }); setLog(''); })}>
                {current.status === 'draft' ? 'Generate' : current.status === 'generating' ? 'Generating…' : 'Run again'}
              </button>
              {(current.status === 'completed' || current.status === 'failed') && (
                <a href={`/api/projects/${current.id}/download`} download>Download code</a>
              )}
              <button disabled={busy || current.status === 'generating'}
                onClick={() => confirming
                  ? act(async () => { await api(`/${current.id}`, { method: 'DELETE' }); open(null); })
                  : setConfirming(true)}>
                {confirming ? 'Confirm delete' : 'Delete'}
              </button>
            </div>
            {log && <pre aria-label="Pipeline log">{log}</pre>}
          </>
        )}
      </main>
    </div>
  );
}
