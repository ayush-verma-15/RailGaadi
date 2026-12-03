'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MapPin, Plus, ShieldAlert } from 'lucide-react';

interface Complaint {
  id: string;
  trainNumber: string;
  trainName: string;
  coach: string;
  seat: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  status: string;
  createdAt: string;
}

const categories = ['Cleanliness', 'AC Temperature', 'Food', 'Water', 'Staff Behavior', 'Safety', 'Washroom', 'Noise', 'Other'];

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    trainNumber: '', trainName: '', coach: '', seat: '', category: '',
    severity: 'medium', title: '', description: '', location: '', visibility: 'anonymous',
  });

  async function loadComplaints() {
    const response = await fetch('/api/complaints', { cache: 'no-store' });
    const data = await response.json();
    if (response.ok) setComplaints(data.data || []);
  }

  useEffect(() => { loadComplaints(); }, []);

  function updateField(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submitEmergencyHygiene() {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/emergency/hygiene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainNumber: form.trainNumber,
          trainName: form.trainName,
          coach: form.coach,
          seat: form.seat,
          area: form.location || 'washroom',
          description: form.description || 'Urgent washroom or hygiene issue reported.',
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to send emergency report');
      setSuccess(`${data.message} Reference: ${data.complaintId}`);
      setComplaints((current) => [data.data, ...current]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to send emergency report');
    } finally {
      setLoading(false);
    }
  }

  async function submitComplaint(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to submit complaint');

      setSuccess(`${data.message}. Reference: ${data.complaintId}`);
      setComplaints((current) => [data.data, ...current]);
      setForm({ trainNumber: '', trainName: '', coach: '', seat: '', category: '', severity: 'medium', title: '', description: '', location: '', visibility: 'anonymous' });
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 py-6">
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-2xl font-black text-white"><ShieldAlert className="h-6 w-6 text-cyan-400" />Complaint Desk</div>
          <p className="mt-1 text-sm text-slate-400">Report coach, service, safety, cleanliness, and hygiene issues.</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={submitEmergencyHygiene} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-black text-rose-300 hover:bg-rose-500/20">
            <ShieldAlert className="h-4 w-4" /> Emergency Hygiene
          </button>
          <button type="button" onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-black text-slate-950 hover:bg-cyan-400">
            <Plus className="h-4 w-4" /> Report Issue
          </button>
        </div>
      </div>

      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300"><AlertCircle className="h-5 w-5" />{error}</div>}
      {success && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300"><CheckCircle2 className="h-5 w-5" />{success}</div>}

      {open && (
        <form onSubmit={submitComplaint} className="glass-panel space-y-5 rounded-2xl border border-slate-800 p-5 md:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            {[
              ['trainNumber', 'Train Number', 'text', '22436'], ['trainName', 'Train Name', 'text', 'e.g. Vande Bharat'],
              ['coach', 'Coach', 'text', 'A1'], ['seat', 'Seat / Berth', 'text', '42'],
              ['title', 'Issue Title', 'text', 'Brief issue summary'],
              ['location', 'Location', 'text', 'washroom / corridor'],
            ].map(([name, label, type, placeholder]) => (
              <label key={name} className="block">
                <span className="mb-2 block text-xs font-bold text-slate-300">{label}</span>
                <input name={name} type={type} value={form[name as keyof typeof form]} onChange={(event) => updateField(name, event.target.value)} placeholder={placeholder} required={name !== 'trainName' && name !== 'seat' && name !== 'location'} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500" />
              </label>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label><span className="mb-2 block text-xs font-bold text-slate-300">Category</span><select value={form.category} onChange={(event) => updateField('category', event.target.value)} required className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white"><option value="">Select category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
            <label><span className="mb-2 block text-xs font-bold text-slate-300">Severity</span><select value={form.severity} onChange={(event) => updateField('severity', event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
            <label><span className="mb-2 block text-xs font-bold text-slate-300">Visibility</span><select value={form.visibility} onChange={(event) => updateField('visibility', event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white"><option value="anonymous">Anonymous</option><option value="private">Private</option><option value="public">Public</option></select></label>
          </div>

          <label className="block"><span className="mb-2 block text-xs font-bold text-slate-300">Description</span><textarea value={form.description} onChange={(event) => updateField('description', event.target.value)} rows={4} required placeholder="Describe the issue and any immediate safety concern." className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500" /></label>

          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-60">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}{loading ? 'Submitting...' : 'Submit Complaint'}</button>
        </form>
      )}

      <div className="space-y-3">
        {complaints.map((complaint) => (
          <article key={complaint.id} className="glass-panel rounded-2xl border border-slate-800 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="font-mono text-xs font-bold text-cyan-400">#{complaint.trainNumber}</span><h2 className="mt-1 text-lg font-bold text-white">{complaint.title}</h2></div><span className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-mono font-bold uppercase text-slate-300">{complaint.status}</span></div>
            <p className="mt-3 text-sm text-slate-400">{complaint.description}</p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />Coach {complaint.coach}</span><span>{complaint.category}</span><span className="uppercase">{complaint.severity}</span><span>{new Date(complaint.createdAt).toLocaleString()}</span></div>
          </article>
        ))}
        {complaints.length === 0 && <div className="rounded-2xl border border-dashed border-slate-800 py-12 text-center text-sm text-slate-500">No complaints submitted yet.</div>}
      </div>
    </div>
  );
}
