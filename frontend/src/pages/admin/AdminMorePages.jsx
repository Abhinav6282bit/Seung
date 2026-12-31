import React, { useEffect, useState } from 'react';
import { Plus, Download, Trash2, FileBarChart2, Save } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAcademy } from '../../context/AcademyContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { LoadingState, PageHeader, StatusBadge } from '../../components/common/CommonUI';

export function CertificatesMedalsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]); const [certs, setCerts] = useState([]); const [medals, setMedals] = useState([]);
  const [cf, setCf] = useState({ studentId: '', certificateTitle: '', certificateType: 'belt_examination', issueDate: todayIsoDate() });
  const [mf, setMf] = useState({ studentId: '', medalType: 'gold', category: '', awardDate: todayIsoDate() });
  const load = () => Promise.all([api.get('/students', { params: { limit: 100 } }), api.get('/certificates'), api.get('/medals')]).then(([s, c, m]) => { setStudents(s.data.data || []); setCerts(c.data.data || []); setMedals(m.data.data || []); }).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-6">
      <PageHeader title="Certificates & Medals" />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/certificates', cf); toast.success('Certificate issued.'); load(); }} className="card space-y-3">
          <h3 className="font-display text-lg font-bold uppercase">Issue Certificate</h3>
          <select required className="input" value={cf.studentId} onChange={(e) => setCf({ ...cf, studentId: e.target.value })}><option value="">Select student...</option>{students.map((s) => <option key={s._id} value={s._id}>{s.personalDetails?.fullName}</option>)}</select>
          <input required className="input" placeholder="Certificate Title" value={cf.certificateTitle} onChange={(e) => setCf({ ...cf, certificateTitle: e.target.value })} />
          <button type="submit" className="btn-primary w-full"><Plus className="h-4 w-4" /> Create Certificate</button>
        </form>
        <form onSubmit={async (e) => { e.preventDefault(); await api.post('/medals', mf); toast.success('Medal recorded.'); load(); }} className="card space-y-3">
          <h3 className="font-display text-lg font-bold uppercase">Record Medal</h3>
          <select required className="input" value={mf.studentId} onChange={(e) => setMf({ ...mf, studentId: e.target.value })}><option value="">Select student...</option>{students.map((s) => <option key={s._id} value={s._id}>{s.personalDetails?.fullName}</option>)}</select>
          <select className="input" value={mf.medalType} onChange={(e) => setMf({ ...mf, medalType: e.target.value })}><option value="gold">Gold</option><option value="silver">Silver</option><option value="bronze">Bronze</option></select>
          <input className="input" placeholder="Category" value={mf.category} onChange={(e) => setMf({ ...mf, category: e.target.value })} />
          <button type="submit" className="btn-dark w-full">Record Medal</button>
        </form>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-2">{certs.map((c) => <div key={c._id} className="flex justify-between items-center bg-brand-surface p-3 rounded-lg text-sm"><span>{c.certificateTitle} — {c.studentId?.personalDetails?.fullName}</span><div className="inline-flex gap-1.5"><button onClick={() => downloadBlob(`/certificates/${c._id}/download`, `${c.certificateNumber}.pdf`)} className="btn-secondary py-1 text-xs">PDF</button><button onClick={async () => { if (window.confirm('Delete this certificate?')) { await api.delete(`/certificates/${c._id}`); load(); } }} className="btn-secondary py-1 px-2 text-brand-red"><Trash2 className="h-3.5 w-3.5" /></button></div></div>)}</div>
        <div className="card space-y-2">{medals.map((m) => <div key={m._id} className="flex justify-between items-center bg-brand-surface p-3 rounded-lg text-sm"><span>{m.studentId?.personalDetails?.fullName} — <span className="badge bg-brand-gold/25 uppercase">{m.medalType}</span></span><button onClick={async () => { if (window.confirm('Delete this medal?')) { await api.delete(`/medals/${m._id}`); load(); } }} className="btn-secondary py-1 px-2 text-brand-red"><Trash2 className="h-3.5 w-3.5" /></button></div>)}</div>
      </div>
    </div>
  );
}

export { CompetitionsPage } from './CompetitionsPage.jsx';

export function AnnouncementsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]); const [form, setForm] = useState({ title: '', message: '', category: 'general', targetAudience: ['all'] });
  const load = () => api.get('/announcements').then((r) => setItems(r.data.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" />
      <form onSubmit={async (e) => { e.preventDefault(); await api.post('/announcements', form); setForm({ title: '', message: '', category: 'general', targetAudience: ['all'] }); toast.success('Published.'); load(); }} className="card space-y-3">
        <input required className="input" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea required rows={3} className="input" placeholder="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        <button type="submit" className="btn-primary">Publish</button>
      </form>
      <div className="space-y-3">{items.map((a) => <div key={a._id} className="card flex justify-between"><div><h4 className="font-semibold">{a.title}</h4><p className="text-sm text-neutral-600">{a.message}</p></div><button onClick={async () => { await api.delete(`/announcements/${a._id}`); load(); }} className="btn-secondary text-brand-red px-2 py-1"><Trash2 className="h-4 w-4" /></button></div>)}</div>
    </div>
  );
}

const REPORT_TYPES = ['students', 'attendance', 'fee-collection', 'pending-fees', 'belt-progression', 'examinations', 'practice', 'competitions', 'achievements'];
export function ReportsPage() {
  const toast = useToast();
  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Exports" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORT_TYPES.map((k) => (
          <div key={k} className="card space-y-3">
            <div className="flex items-center gap-2"><FileBarChart2 className="h-5 w-5 text-brand-red" /><span className="font-semibold capitalize">{k.replace('-', ' ')}</span></div>
            <div className="flex gap-2">
              <button onClick={() => downloadBlob(`/reports/${k}?format=pdf`, `${k}.pdf`).catch((e) => toast.error(getErrorMessage(e)))} className="btn-primary flex-1 py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> PDF</button>
              <button onClick={() => downloadBlob(`/reports/${k}?format=csv`, `${k}.csv`).catch((e) => toast.error(getErrorMessage(e)))} className="btn-secondary flex-1 py-1.5 text-xs"><Download className="h-3.5 w-3.5" /> CSV</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AcademySettingsPage() {
  const toast = useToast(); const { reload } = useAcademy();
  const [settings, setSettings] = useState(null);
  useEffect(() => { api.get('/settings').then((r) => setSettings(r.data.data)).catch(() => {}); }, []);
  if (!settings) return <LoadingState />;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); await api.put('/settings', settings); await reload(); toast.success('Settings saved.'); }} className="space-y-6">
      <PageHeader title="Academy Settings" actions={<button type="submit" className="btn-primary"><Save className="h-4 w-4" /> Save Settings</button>} />
      <div className="card grid gap-4 sm:grid-cols-2">
        <div><label className="label">Academy Name</label><input className="input" value={settings.academyName || ''} onChange={(e) => setSettings({ ...settings, academyName: e.target.value })} /></div>
        <div><label className="label">Contact Phone</label><input className="input" value={settings.contactDetails?.phone || ''} onChange={(e) => setSettings({ ...settings, contactDetails: { ...settings.contactDetails, phone: e.target.value } })} /></div>
        <div><label className="label">Contact Email</label><input className="input" value={settings.contactDetails?.email || ''} onChange={(e) => setSettings({ ...settings, contactDetails: { ...settings.contactDetails, email: e.target.value } })} /></div>
        <div><label className="label">WhatsApp</label><input className="input" value={settings.contactDetails?.whatsapp || ''} onChange={(e) => setSettings({ ...settings, contactDetails: { ...settings.contactDetails, whatsapp: e.target.value } })} /></div>
        <div className="sm:col-span-2"><label className="label">Default Monthly Fee (INR)</label><input type="number" className="input max-w-xs" value={settings.feeSettings?.defaultMonthlyFee ?? 1000} onChange={(e) => setSettings({ ...settings, feeSettings: { ...settings.feeSettings, defaultMonthlyFee: Number(e.target.value) } })} /></div>
      </div>
    </form>
  );
}
