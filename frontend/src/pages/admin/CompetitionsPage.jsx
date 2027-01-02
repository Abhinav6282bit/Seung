import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Trophy, Upload, Download, FileText, CheckCircle2, XCircle, Printer } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/common/CommonUI';

const INITIAL = {
  name: '',
  location: '',
  date: todayIsoDate(),
  registrationDeadline: '',
  categories: 'Sparring, Poomsae',
  description: '',
};

export function CompetitionsPage() {
  const toast = useToast();
  const [comps, setComps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL);
  const [templateFile, setTemplateFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/competitions');
      setComps(res.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
      if (templateFile) fd.append('formTemplate', templateFile);
      await api.post('/competitions', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Competition published to Student portal!');
      setForm(INITIAL);
      setTemplateFile(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const setRegStatus = async (compId, regId, status) => {
    try {
      await api.patch(`/competitions/${compId}/registrations/${regId}`, { status });
      toast.success(`Registration marked ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (comp) => {
    if (!window.confirm(`Delete competition "${comp.name}" and all its registrations?`)) return;
    try {
      await api.delete(`/competitions/${comp._id}`);
      toast.success('Competition deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState message="Loading competition registrations..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competition Registration"
        description="Create competitions, upload registration forms, review student submissions, and print PDF forms."
      />

      <form onSubmit={handleCreate} className="card space-y-4 border-t-4 border-t-brand-red">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-brand-black">
          <Plus className="h-5 w-5 text-brand-red" /> Publish New Competition
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className="label">Competition Name *</label><input required className="input" placeholder="e.g., District Taekwondo Open" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Event Date *</label><input required type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label className="label">Venue / Location</label><input className="input" placeholder="e.g., Trivandrum" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div><label className="label">Registration Deadline</label><input type="date" className="input" value={form.registrationDeadline} onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Categories (comma-separated)</label><input className="input" value={form.categories} onChange={(e) => setForm({ ...form, categories: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <label className="label">Upload Registration Form (PDF / JPG / PNG)</label>
            <label className="btn-secondary w-full cursor-pointer justify-start py-2 text-xs">
              <Upload className="h-4 w-4 shrink-0 text-brand-red" />
              <span className="truncate">{templateFile ? templateFile.name : 'Choose blank form file (optional)'}</span>
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setTemplateFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <div className="sm:col-span-2 lg:col-span-4"><label className="label">Instructions / Notes for Students</label><textarea rows={2} className="input" placeholder="e.g., Fill form, attach Aadhar copy, submit before deadline..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Plus className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Competition'}
        </button>
      </form>

      {comps.length === 0 ? (
        <EmptyState icon={Trophy} title="No competitions published yet" description="Create a competition above — students will automatically see it under their Competitions tab." />
      ) : (
        <div className="space-y-6">
          {comps.map((c) => {
            const regs = c.registrations || [];
            return (
              <div key={c._id} className="card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold uppercase text-brand-black">{c.name}</h3>
                      <StatusBadge status={c.status} />
                      <span className="badge bg-brand-black text-brand-gold">{regs.length} submission(s)</span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">
                      Event: <strong>{formatDate(c.date)}</strong> • Venue: {c.location || 'TBD'}
                      {c.registrationDeadline && <> • Deadline: <strong>{formatDate(c.registrationDeadline)}</strong></>}
                    </p>
                    {c.description && <p className="mt-1 text-xs text-neutral-500">{c.description}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {c.formTemplateUrl && (
                      <a href={c.formTemplateUrl} target="_blank" rel="noreferrer" className="btn-secondary py-1.5 px-3 text-xs">
                        <FileText className="h-3.5 w-3.5" /> Form Template
                      </a>
                    )}
                    <button
                      onClick={() => downloadBlob(`/competitions/${c._id}/pdf`, `competition-${c.name.replace(/[^a-z0-9]/gi, '-')}.pdf`).catch((e) => toast.error(getErrorMessage(e)))}
                      className="btn-dark py-1.5 px-3 text-xs"
                    >
                      <Printer className="h-3.5 w-3.5" /> Print All PDF
                    </button>
                    <button onClick={() => handleDelete(c)} className="btn-secondary py-1.5 px-2.5 text-xs text-brand-red">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {regs.length === 0 ? (
                  <p className="py-3 text-center text-xs text-neutral-400">No student registrations submitted yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="table-th">Att#</th>
                          <th className="table-th">Student</th>
                          <th className="table-th">Category</th>
                          <th className="table-th">Weight / Age</th>
                          <th className="table-th">Submitted Form</th>
                          <th className="table-th">Status</th>
                          <th className="table-th text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {regs.map((r) => (
                          <tr key={r._id}>
                            <td className="table-td font-mono text-xs font-bold">#{r.studentId?.serialNumber ?? '—'}</td>
                            <td className="table-td">
                              <div className="font-semibold text-brand-black">{r.studentId?.personalDetails?.fullName || 'Student'}</div>
                              <div className="text-[11px] text-neutral-500">{r.studentId?.currentBeltId?.name || '—'} • {r.studentId?.personalDetails?.contactNumber || ''}</div>
                            </td>
                            <td className="table-td font-medium">{r.category}</td>
                            <td className="table-td text-xs">{r.weightKg ? `${r.weightKg} kg` : '—'}{r.ageGroup ? ` • ${r.ageGroup}` : ''}</td>
                            <td className="table-td text-xs">
                              {r.submittedFormUrl ? (
                                <a href={r.submittedFormUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-red hover:underline">
                                  <FileText className="h-3.5 w-3.5" /> View File
                                </a>
                              ) : <span className="text-neutral-400">Digital only</span>}
                            </td>
                            <td className="table-td"><StatusBadge status={r.status} /></td>
                            <td className="table-td text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => downloadBlob(`/competitions/${c._id}/registrations/${r._id}/pdf`, `reg-${r.studentId?.serialNumber || r._id}.pdf`).catch((e) => toast.error(getErrorMessage(e)))}
                                  className="btn-gold px-2 py-1 text-xs"
                                  title="Print Registration Form PDF"
                                >
                                  <Download className="h-3.5 w-3.5" /> PDF
                                </button>
                                <button onClick={() => setRegStatus(c._id, r._id, 'approved')} className="btn-secondary px-2 py-1 text-xs text-emerald-700" title="Approve">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                                <button onClick={() => setRegStatus(c._id, r._id, 'rejected')} className="btn-secondary px-2 py-1 text-xs text-brand-red" title="Reject">
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
