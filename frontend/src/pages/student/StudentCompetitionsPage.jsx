import React, { useEffect, useState } from 'react';
import { Trophy, FileText, Upload, Download, CheckCircle2, Send } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../../components/common/CommonUI';

const AGE_GROUPS = ['Sub-Junior', 'Cadet', 'Junior', 'Senior', 'Open'];

export function StudentCompetitionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const studentProfile = user?.studentProfile;
  const studentId = studentProfile?._id;
  const [comps, setComps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeComp, setActiveComp] = useState(null);
  const [filledFile, setFilledFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    category: 'Sparring',
    ageGroup: 'Junior',
    weightKg: '',
    weightCategory: '',
    notes: '',
  });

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

  const openRegister = (comp) => {
    setActiveComp(comp);
    setFilledFile(null);
    const existing = (comp.registrations || []).find((r) => String(r.studentId?._id || r.studentId) === String(studentId));
    setForm({
      category: existing?.category || comp.categories?.[0] || 'Sparring',
      ageGroup: existing?.ageGroup || 'Junior',
      weightKg: existing?.weightKg ?? studentProfile?.personalDetails?.weightKg ?? '',
      weightCategory: existing?.weightCategory || '',
      notes: existing?.notes || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeComp) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
      if (filledFile) fd.append('filledForm', filledFile);
      await api.post(`/competitions/${activeComp._id}/register`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Registration submitted to your Coach & Admin!');
      setActiveComp(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading competitions..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Competitions"
        description="View open competitions, download forms, submit your entry, and print your registration PDF."
      />

      {comps.length === 0 ? (
        <EmptyState icon={Trophy} title="No competitions available yet" description="When your Coach or Admin publishes a competition, it will appear here for registration." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {comps.map((c) => {
            const myReg = (c.registrations || []).find((r) => String(r.studentId?._id || r.studentId) === String(studentId));
            return (
              <div key={c._id} className="card space-y-4 border-t-4 border-t-brand-red">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold uppercase text-brand-black">{c.name}</h3>
                    <p className="mt-1 text-xs text-neutral-600">
                      Date: <strong>{formatDate(c.date)}</strong> • Venue: {c.location || 'TBD'}
                    </p>
                    {c.registrationDeadline && (
                      <p className="text-xs text-brand-red font-semibold">Deadline: {formatDate(c.registrationDeadline)}</p>
                    )}
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                {c.description && <p className="text-sm text-neutral-600">{c.description}</p>}

                <div className="flex flex-wrap gap-1.5">
                  {(c.categories || []).map((cat) => (
                    <span key={cat} className="badge bg-brand-surface text-brand-black">{cat}</span>
                  ))}
                </div>

                {myReg && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="h-4 w-4" /> Registration Submitted
                      </span>
                      <StatusBadge status={myReg.status} />
                    </div>
                    <p>Category: <strong>{myReg.category}</strong> • {myReg.ageGroup} {myReg.weightKg ? `• ${myReg.weightKg} kg` : ''}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {c.formTemplateUrl && (
                    <a href={c.formTemplateUrl} target="_blank" rel="noreferrer" className="btn-secondary py-2 text-xs">
                      <FileText className="h-3.5 w-3.5" /> Download Blank Form
                    </a>
                  )}
                  <button onClick={() => openRegister(c)} className="btn-primary py-2 text-xs">
                    <Send className="h-3.5 w-3.5" /> {myReg ? 'Update Registration' : 'Fill & Submit Form'}
                  </button>
                  {myReg && (
                    <button
                      onClick={() => downloadBlob(`/competitions/${c._id}/registrations/${myReg._id}/pdf`, `my-registration.pdf`).catch((e) => toast.error(getErrorMessage(e)))}
                      className="btn-gold py-2 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> My Form PDF
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(activeComp)} onClose={() => setActiveComp(null)} title={activeComp ? `Register — ${activeComp.name}` : 'Register'}>
        {activeComp && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Category *</label>
                <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {(activeComp.categories?.length ? [...activeComp.categories, 'Both (Sparring & Poomsae)'] : ['Sparring', 'Poomsae', 'Both']).map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Age Group</label>
                <select className="input" value={form.ageGroup} onChange={(e) => setForm({ ...form, ageGroup: e.target.value })}>
                  {AGE_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Current Weight (kg)</label>
                <input type="number" step="0.1" min="0" className="input" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
              </div>
              <div>
                <label className="label">Weight Category (optional)</label>
                <input className="input" placeholder="e.g., Under 54 kg" value={form.weightCategory} onChange={(e) => setForm({ ...form, weightCategory: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Upload Filled Form (PDF / JPG / PNG, optional)</label>
              <label className="btn-secondary w-full cursor-pointer justify-start py-2 text-xs">
                <Upload className="h-4 w-4 text-brand-red" />
                <span className="truncate">{filledFile ? filledFile.name : 'Attach filled/signed form'}</span>
                <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setFilledFile(e.target.files?.[0] || null)} />
              </label>
            </div>
            <div>
              <label className="label">Notes / Remarks</label>
              <textarea rows={2} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActiveComp(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                <Send className="h-4 w-4" /> {submitting ? 'Submitting...' : 'Submit Registration'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
