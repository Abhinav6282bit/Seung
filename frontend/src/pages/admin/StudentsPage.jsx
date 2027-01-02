import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Eye, Edit2, Ban, CheckCircle2, Trash2, Users, Copy, Upload } from 'lucide-react';
import { api, getErrorMessage, resolveMediaUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { AGE_CATEGORIES, BLOOD_GROUPS, DOBOK_SIZES, getAgeCategory, maskAadhaar } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, ErrorState, LoadingState, Modal, PageHeader, SmartAvatar, StatusBadge } from '../../components/common/CommonUI';

const INITIAL = {
  fullName: '', email: '', password: '', phone: '', whatsappNumber: '', dateOfBirth: '', gender: 'prefer_not_to_say',
  aadhaarNumber: '', bloodGroup: '', nationality: 'Indian', heightCm: '', weightKg: '', dobokSize: '',
  medicalConditions: '', schoolOrOccupation: '',
  address: '', city: '', state: 'Kerala', pinCode: '',
  guardianName: '', guardianPhone: '', guardianEmail: '', guardianRelationship: 'Parent',
  currentBeltId: '', monthlyFee: '', profilePhotoUrl: '', notes: '',
};

export function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const basePath = isAdmin ? '/admin/students' : '/instructor/students';
  const [params] = useSearchParams();
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [belts, setBelts] = useState([]);
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [creds, setCredentials] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/students', { params: { search: search || undefined, status: statusFilter || undefined, limit: 50 } });
      setStudents(res.data.data || []); setMeta(res.data.meta || { total: 0 });
    } catch (e) { setError(getErrorMessage(e)); } finally { setLoading(false); }
  };

  useEffect(() => { api.get('/belts').then((b) => setBelts(b.data.data || [])).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null); setForm(INITIAL); setPhotoFile(null); setPhotoPreview(''); setModalOpen(true);
  };

  const openEdit = (s) => {
    const p = s.personalDetails || {};
    setEditing(s);
    setForm({
      fullName: p.fullName || '', email: p.email || '', password: '',
      phone: p.contactNumber || '', whatsappNumber: p.whatsappNumber || '',
      dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().slice(0, 10) : '',
      gender: p.gender || 'prefer_not_to_say',
      aadhaarNumber: p.aadhaarNumber || '', bloodGroup: p.bloodGroup || '', nationality: p.nationality || 'Indian',
      heightCm: p.heightCm ?? '', weightKg: p.weightKg ?? '', dobokSize: p.dobokSize || '',
      medicalConditions: p.medicalConditions || '', schoolOrOccupation: p.schoolOrOccupation || '',
      address: p.address || '', city: p.city || '', state: p.state || 'Kerala', pinCode: p.pinCode || '',
      guardianName: s.guardianDetails?.name || '', guardianPhone: s.guardianDetails?.contactNumber || '',
      guardianEmail: s.guardianDetails?.email || '', guardianRelationship: s.guardianDetails?.relationship || 'Parent',
      currentBeltId: s.currentBeltId?._id || '', monthlyFee: s.monthlyFee ?? '',
      profilePhotoUrl: p.profilePhotoUrl || '', notes: s.notes || '',
    });
    setPhotoFile(null);
    setPhotoPreview(resolveMediaUrl(p.profilePhotoUrl || ''));
    setModalOpen(true);
  };

  const uploadPhoto = async (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    await api.post(`/students/${id}/photo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        currentBeltId: form.currentBeltId || null,
        monthlyFee: form.monthlyFee !== '' ? Number(form.monthlyFee) : null,
        heightCm: form.heightCm !== '' ? Number(form.heightCm) : null,
        weightKg: form.weightKg !== '' ? Number(form.weightKg) : null,
      };
      if (!payload.password || !payload.password.trim()) delete payload.password;
      if (editing) {
        if (!isAdmin) { delete payload.email; delete payload.password; }
        await api.put(`/students/${editing._id}`, payload);
        if (photoFile) await uploadPhoto(editing._id, photoFile);
        toast.success(payload.password ? 'Student updated & password changed!' : 'Student updated.');
      } else {
        const res = await api.post('/students', payload);
        const createdId = res.data.data?.student?._id;
        if (photoFile && createdId) await uploadPhoto(createdId, photoFile);
        if (!payload.password) setCredentials(res.data.data);
        toast.success('Student admitted!');
      }
      setForm(INITIAL); setModalOpen(false); load();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setSaving(false); }
  };

  const handleStatus = async (s, nextStatus) => {
    if (!window.confirm(`Are you sure you want to ${nextStatus === 'blocked' ? 'block' : 'activate'} ${s.personalDetails?.fullName}?`)) return;
    try { await api.patch(`/students/${s._id}/status`, { status: nextStatus }); toast.success(`Student marked ${nextStatus}.`); load(); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Permanently delete student ${s.personalDetails?.fullName} (${s.studentId})?`)) return;
    try { await api.delete(`/students/${s._id}`); toast.success('Student deleted.'); load(); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const copyStudentDetails = () => {
    const beltName = belts.find((b) => b._id === form.currentBeltId)?.name || 'Unassigned';
    const text = [
      `SEUNG TAEKWONDO ACADEMY — Student Details`,
      editing?.serialNumber ? `Attendance / Sl No: #${editing.serialNumber}` : '',
      editing?.studentId ? `Student ID: ${editing.studentId}` : '',
      `Name: ${form.fullName}`,
      `Email: ${form.email}`,
      `Phone: ${form.phone || '—'}`,
      `WhatsApp: ${form.whatsappNumber || '—'}`,
      `Aadhaar: ${form.aadhaarNumber || '—'}`,
      `DOB: ${form.dateOfBirth || '—'}`,
      `Gender: ${form.gender}`,
      `Blood Group: ${form.bloodGroup || '—'}`,
      `Nationality: ${form.nationality || 'Indian'}`,
      `Height / Weight: ${form.heightCm || '—'} cm / ${form.weightKg || '—'} kg`,
      `Dobok Size: ${form.dobokSize ? `${form.dobokSize} cm` : '—'}`,
      `Belt: ${beltName}`,
      `Medical Notes: ${form.medicalConditions || 'None'}`,
      `School / Occupation: ${form.schoolOrOccupation || '—'}`,
      `Address: ${[form.address, form.city, form.state, form.pinCode].filter(Boolean).join(', ') || '—'}`,
      `Guardian: ${form.guardianName || '—'} (${form.guardianPhone || '—'})`,
      `Guardian Email: ${form.guardianEmail || '—'}`,
    ].filter(Boolean).join('\n');
    navigator.clipboard?.writeText(text);
    toast.success('Student details copied to clipboard!');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdmin ? 'Student Management' : 'Student Details'}
        description={`${meta.total} student record(s)`}
        actions={isAdmin && <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Admit Student</button>}
      />
      <div className="card grid gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-neutral-400" /><input className="input pl-9" placeholder="Search name, ID, email..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {AGE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </select>
        <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="blocked">Blocked</option><option value="graduated">Graduated</option>
        </select>
      </div>
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={load} /> : students.length === 0 ? (
        <EmptyState icon={Users} title="No students yet" action={<button onClick={openCreate} className="btn-primary">Admit First Student</button>} />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead><tr><th className="table-th">Sl / Att No</th><th className="table-th">Student</th><th className="table-th">Contact</th><th className="table-th">Details</th><th className="table-th">Category</th><th className="table-th">Belt</th><th className="table-th">Status</th><th className="table-th text-right">Actions</th></tr></thead>
            <tbody>
              {students
                .filter((s) => !categoryFilter || getAgeCategory(s.personalDetails?.dateOfBirth)?.label === categoryFilter)
                .map((s, idx) => {
                  const ageCat = getAgeCategory(s.personalDetails?.dateOfBirth);
                  return (
                <tr key={s._id} className="hover:bg-brand-surface/40">
                  <td className="table-td">
                    <span className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-lg bg-brand-black px-2 font-mono text-xs font-bold text-brand-gold">#{s.serialNumber ?? idx + 1}</span>
                  </td>
                  <td className="table-td">
                    <div className="flex items-center gap-3">
                      <SmartAvatar src={resolveMediaUrl(s.personalDetails?.profilePhotoUrl)} name={s.personalDetails?.fullName || 'S'} className="h-9 w-9 rounded-full text-xs" />
                      <div>
                        <div className="font-semibold text-brand-black">{s.personalDetails?.fullName}</div>
                        <div className="text-xs text-neutral-500 font-mono">{s.studentId} • {s.personalDetails?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="table-td text-xs">
                    <div>{s.personalDetails?.contactNumber || '—'}</div>
                    {s.personalDetails?.whatsappNumber && <div className="text-[11px] text-emerald-700">WA: {s.personalDetails.whatsappNumber}</div>}
                  </td>
                  <td className="table-td text-xs text-neutral-600">
                    <div>{s.personalDetails?.bloodGroup ? `Blood: ${s.personalDetails.bloodGroup}` : '—'}{s.personalDetails?.weightKg ? ` • ${s.personalDetails.weightKg} kg` : ''}</div>
                    {s.personalDetails?.aadhaarNumber && <div className="font-mono text-[11px] text-neutral-500">ID: {maskAadhaar(s.personalDetails.aadhaarNumber)}</div>}
                  </td>
                  <td className="table-td">
                    {ageCat ? (
                      <div className="flex flex-col items-start gap-0.5">
                        <span className={`badge ${ageCat.color}`}>{ageCat.label}</span>
                        <span className="text-[10px] text-neutral-500">{ageCat.age} yrs</span>
                      </div>
                    ) : (
                      <span className="text-xs text-neutral-400">—</span>
                    )}
                  </td>
                  <td className="table-td"><BeltBadge belt={s.currentBeltId} /></td>
                  <td className="table-td"><StatusBadge status={s.status} /></td>
                  <td className="table-td text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link to={`${basePath}/${s._id}`} className="btn-secondary px-2 py-1 text-xs" title="View"><Eye className="h-3.5 w-3.5" /></Link>
                      <button onClick={() => openEdit(s)} className="btn-secondary px-2 py-1 text-xs" title="Edit"><Edit2 className="h-3.5 w-3.5" /></button>
                      {s.status === 'blocked' ? (
                        <button onClick={() => handleStatus(s, 'active')} className="btn-secondary px-2 py-1 text-xs text-emerald-700" title="Unblock"><CheckCircle2 className="h-3.5 w-3.5" /></button>
                      ) : (
                        <button onClick={() => handleStatus(s, 'blocked')} className="btn-secondary px-2 py-1 text-xs text-amber-700" title="Block"><Ban className="h-3.5 w-3.5" /></button>
                      )}
                      <button onClick={() => handleDelete(s)} className="btn-secondary px-2 py-1 text-xs text-brand-red" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Student — ${editing.studentId}` : 'Admit New Student'} size="xl">
        <form onSubmit={submit} className="space-y-5">
          {/* Photo */}
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-brand-surface p-4">
            {photoPreview ? <img src={photoPreview} alt="Preview" className="h-20 w-20 rounded-xl border border-neutral-300 object-cover" /> : (
              <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-brand-black font-display text-2xl font-bold text-brand-gold">{form.fullName?.charAt(0) || 'S'}</div>
            )}
            <div className="flex-1 space-y-2 w-full">
              <label className="btn-secondary cursor-pointer py-2 text-xs">
                <Upload className="h-3.5 w-3.5" /> Upload Student Photo (JPG/PNG/WebP)
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
              </label>
              <input className="input text-xs" placeholder="Or paste image URL (optional)" value={form.profilePhotoUrl} onChange={(e) => { setForm({ ...form, profilePhotoUrl: e.target.value }); setPhotoPreview(e.target.value); }} />
            </div>
          </div>

          {/* Account & Identity */}
          <div>
            <h4 className="mb-3 border-b border-neutral-100 pb-1 text-xs font-bold uppercase tracking-widest text-brand-red">Personal & Identity Details</h4>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><label className="label">Full Name *</label><input required className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div><label className="label">Student Email *{!isAdmin && editing ? ' (Admin only)' : ''}</label><input required type="email" disabled={!isAdmin && Boolean(editing)} className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              {isAdmin && (
                <div><label className="label">{editing ? 'New Password (optional reset)' : 'Login Password (min 8 chars)'}</label><input type="text" minLength={8} className="input" placeholder={editing ? 'Leave blank to keep current' : 'Leave blank to auto-generate'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              )}
              <div><label className="label">Aadhaar Number (12 digits)</label><input className="input font-mono" maxLength={14} placeholder="1234 5678 9012" value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /></div>
              <div>
                <label className="label">Date of Birth</label>
                <input type="date" className="input" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
                {(() => {
                  const cat = getAgeCategory(form.dateOfBirth);
                  return cat ? (
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-500">
                      Auto Category: <span className={`badge ${cat.color}`}>{cat.label}</span> ({cat.age} yrs)
                    </p>
                  ) : null;
                })()}
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="prefer_not_to_say">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">Blood Group</label>
                <select className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                  <option value="">Select...</option>{BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
              <div><label className="label">Nationality</label><input className="input" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} /></div>
              <div><label className="label">School / College / Occupation</label><input className="input" value={form.schoolOrOccupation} onChange={(e) => setForm({ ...form, schoolOrOccupation: e.target.value })} /></div>
            </div>
          </div>

          {/* Physical & Training */}
          <div>
            <h4 className="mb-3 border-b border-neutral-100 pb-1 text-xs font-bold uppercase tracking-widest text-brand-red">Physical, Medical & Training</h4>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><label className="label">Current Belt</label><select className="input" value={form.currentBeltId} onChange={(e) => setForm({ ...form, currentBeltId: e.target.value })}><option value="">Default (White Belt)</option>{belts.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></div>
              <div><label className="label">Weight (kg)</label><input type="number" step="0.1" min="0" className="input" placeholder="e.g., 54.5" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></div>
              <div><label className="label">Height (cm)</label><input type="number" step="0.1" min="0" className="input" placeholder="e.g., 162" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} /></div>
              <div>
                <label className="label">Dobok / Uniform Size</label>
                <select className="input" value={form.dobokSize} onChange={(e) => setForm({ ...form, dobokSize: e.target.value })}>
                  <option value="">Select size...</option>{DOBOK_SIZES.map((sz) => <option key={sz} value={sz}>{sz} cm</option>)}
                </select>
              </div>
              <div><label className="label">Monthly Fee (INR)</label><input type="number" min="0" className="input" value={form.monthlyFee} onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })} /></div>
              <div className="sm:col-span-2 lg:col-span-3"><label className="label">Medical Conditions / Allergies</label><input className="input" placeholder="None / specify any injuries or allergies" value={form.medicalConditions} onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })} /></div>
            </div>
          </div>

          {/* Contact, Address & Guardian */}
          <div>
            <h4 className="mb-3 border-b border-neutral-100 pb-1 text-xs font-bold uppercase tracking-widest text-brand-red">Contact, Address & Guardian</h4>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><label className="label">Phone Number</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="label">WhatsApp Number</label><input className="input" placeholder="+91 ..." value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} /></div>
              <div><label className="label">Guardian Name</label><input className="input" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></div>
              <div><label className="label">Guardian Phone</label><input className="input" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></div>
              <div><label className="label">Guardian Email</label><input type="email" className="input" value={form.guardianEmail} onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })} /></div>
              <div><label className="label">City / Place</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label">Full Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div><label className="label">PIN Code</label><input className="input font-mono" maxLength={6} value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} /></div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-4">
            {editing ? (
              <button type="button" onClick={copyStudentDetails} className="btn-gold py-2 text-xs">
                <Copy className="h-3.5 w-3.5" /> Copy Student Details
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Student Account'}</button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(creds)} onClose={() => setCredentials(null)} title="Account Credentials" size="sm">
        {creds && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-brand-surface p-4 font-mono text-xs">
              <div>ID: {creds.student?.studentId}</div>
              <div>Email: {creds.credentials?.email}</div>
              <div>Password: {creds.credentials?.temporaryPassword}</div>
            </div>
            <button onClick={() => { navigator.clipboard?.writeText(`Email: ${creds.credentials?.email}\nPassword: ${creds.credentials?.temporaryPassword}`); toast.success('Copied!'); }} className="btn-secondary w-full"><Copy className="h-4 w-4" /> Copy</button>
            <button onClick={() => setCredentials(null)} className="btn-primary w-full">Done</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
