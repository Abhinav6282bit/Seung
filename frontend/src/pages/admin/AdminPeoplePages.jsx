import React, { useEffect, useState } from 'react';
import { Plus, UserCheck, CalendarClock, Trash2, Edit2, Ban, CheckCircle2, Phone, Mail, Upload, Award } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { BLOOD_GROUPS, DAYS_OF_WEEK, maskAadhaar } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../../components/common/CommonUI';

const POSITIONS = ['Coach', 'Instructor'];

const EMPTY_INSTRUCTOR = {
  name: '', email: '', password: '', phone: '', whatsappNumber: '', position: 'Instructor', currentBeltId: '', danLevel: '',
  dateOfBirth: '', gender: 'prefer_not_to_say', aadhaarNumber: '', bloodGroup: '', nationality: 'Indian',
  heightCm: '', weightKg: '', medicalConditions: '', address: '', city: '', state: 'Kerala', pinCode: '',
  taekwondoUid: '', qualifications: '', experience: '', specialization: '', bio: '', photoUrl: '', publicVisible: true,
};

export function InstructorsPage() {
  const toast = useToast();
  const [instructors, setInstructors] = useState([]);
  const [belts, setBelts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [creds, setCreds] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_INSTRUCTOR);

  const load = async () => {
    setLoading(true);
    try {
      const [iRes, bRes] = await Promise.all([api.get('/instructors'), api.get('/belts')]);
      setInstructors(iRes.data.data || []);
      setBelts(bRes.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null); setForm(EMPTY_INSTRUCTOR); setPhotoFile(null); setPhotoPreview(''); setOpen(true);
  };

  const openEdit = (inst) => {
    setEditing(inst);
    setForm({
      name: inst.userId?.name || '',
      email: inst.userId?.email || '',
      password: '',
      phone: inst.userId?.phone || '',
      whatsappNumber: inst.whatsappNumber || '',
      position: inst.position || 'Instructor',
      currentBeltId: inst.currentBeltId?._id || '',
      danLevel: inst.danLevel || '',
      dateOfBirth: inst.dateOfBirth ? new Date(inst.dateOfBirth).toISOString().slice(0, 10) : '',
      gender: inst.gender || 'prefer_not_to_say',
      aadhaarNumber: inst.aadhaarNumber || '',
      bloodGroup: inst.bloodGroup || '',
      nationality: inst.nationality || 'Indian',
      heightCm: inst.heightCm ?? '',
      weightKg: inst.weightKg ?? '',
      medicalConditions: inst.medicalConditions || '',
      address: inst.address || '',
      city: inst.city || '',
      state: inst.state || 'Kerala',
      pinCode: inst.pinCode || '',
      taekwondoUid: inst.taekwondoUid || '',
      qualifications: inst.qualifications || '',
      experience: inst.experience || '',
      specialization: inst.specialization || '',
      bio: inst.bio || '',
      photoUrl: inst.photoUrl || '',
      publicVisible: inst.publicVisible !== false,
    });
    setPhotoFile(null);
    setPhotoPreview(inst.photoUrl || '');
    setOpen(true);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const uploadPhoto = async (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    await api.post(`/instructors/${id}/photo`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, currentBeltId: form.currentBeltId || null };
      if (!payload.password || !payload.password.trim()) delete payload.password;
      if (editing) {
        await api.put(`/instructors/${editing._id}`, payload);
        if (photoFile) await uploadPhoto(editing._id, photoFile);
        toast.success(payload.password ? 'Instructor updated & password changed!' : 'Instructor updated.');
      } else {
        const res = await api.post('/instructors', payload);
        const createdId = res.data.data?.instructor?._id;
        if (photoFile && createdId) await uploadPhoto(createdId, photoFile);
        if (!payload.password) setCreds(res.data.data.credentials);
        toast.success('Instructor created.');
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (inst, nextStatus) => {
    const label = nextStatus === 'blocked' ? 'block' : nextStatus === 'active' ? 'unblock/activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${label} ${inst.userId?.name}?`)) return;
    try {
      await api.patch(`/instructors/${inst._id}/status`, { status: nextStatus });
      toast.success(`Instructor marked ${nextStatus}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (inst) => {
    if (!window.confirm(`Permanently delete ${inst.userId?.name}? Their login will be removed and assigned batches will become unassigned.`)) return;
    try {
      await api.delete(`/instructors/${inst._id}`);
      toast.success('Instructor deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Instructors & Coaches"
        description="Manage complete coach profiles including photos, phone numbers, belt ranks, positions, and access control."
        actions={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add Instructor</button>}
      />

      {loading ? <LoadingState /> : instructors.length === 0 ? (
        <EmptyState icon={UserCheck} title="No instructors yet" description="Add your coaches and instructors to assign batches and manage classes." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {instructors.map((i) => (
            <div key={i._id} className="card flex flex-col justify-between gap-4 border-t-4 border-t-brand-black">
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  {i.photoUrl ? (
                    <img src={i.photoUrl} alt={i.userId?.name} className="h-16 w-16 shrink-0 rounded-xl border border-neutral-200 object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand-black font-display text-2xl font-bold text-brand-gold">
                      {i.userId?.name?.charAt(0) || 'I'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-display text-lg font-bold text-brand-black">{i.userId?.name}</h3>
                      <StatusBadge status={i.status} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-red">
                      {i.position || 'Instructor'}{i.danLevel ? ` • ${i.danLevel}` : ''}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {i.currentBeltId && <BeltBadge belt={i.currentBeltId} />}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-lg bg-brand-surface p-3 text-xs text-neutral-700">
                  <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0 text-neutral-400" /><span className="truncate">{i.userId?.email}</span></p>
                  <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0 text-neutral-400" /><span>{i.userId?.phone || 'No phone entered'}</span></p>
                  <p className="flex items-center gap-2"><Award className="h-3.5 w-3.5 shrink-0 text-neutral-400" /><span>{i.qualifications || 'No qualifications entered'}</span></p>
                </div>

                <div className="text-xs text-neutral-600 space-y-1">
                  {i.taekwondoUid && <p className="font-mono"><strong>Taekwondo UID:</strong> {i.taekwondoUid}</p>}
                  {i.whatsappNumber && <p><strong>WhatsApp:</strong> {i.whatsappNumber}</p>}
                  {i.aadhaarNumber && <p className="font-mono"><strong>Aadhaar:</strong> {maskAadhaar(i.aadhaarNumber)}</p>}
                  {i.bloodGroup && <p><strong>Blood Group:</strong> {i.bloodGroup}{i.weightKg ? ` • ${i.weightKg} kg` : ''}</p>}
                  {i.specialization && <p><strong>Specialization:</strong> {i.specialization}</p>}
                  {i.experience && <p><strong>Experience:</strong> {i.experience}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                <button onClick={() => openEdit(i)} className="btn-secondary flex-1 py-1.5 text-xs"><Edit2 className="h-3.5 w-3.5" /> Edit</button>
                {i.status === 'blocked' ? (
                  <button onClick={() => handleStatus(i, 'active')} className="btn-secondary py-1.5 px-2.5 text-xs text-emerald-700" title="Unblock"><CheckCircle2 className="h-3.5 w-3.5" /> Unblock</button>
                ) : (
                  <button onClick={() => handleStatus(i, 'blocked')} className="btn-secondary py-1.5 px-2.5 text-xs text-amber-700" title="Block login access"><Ban className="h-3.5 w-3.5" /> Block</button>
                )}
                <button onClick={() => handleDelete(i)} className="btn-secondary py-1.5 px-2.5 text-xs text-brand-red" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Instructor Profile' : 'Add Instructor / Coach'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-brand-surface p-4">
            {photoPreview ? (
              <img src={photoPreview} alt="Preview" className="h-20 w-20 rounded-xl border border-neutral-300 object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-brand-black font-display text-2xl font-bold text-brand-gold">
                {form.name?.charAt(0) || 'P'}
              </div>
            )}
            <div className="flex-1 space-y-2 w-full">
              <label className="btn-secondary cursor-pointer py-2 text-xs">
                <Upload className="h-3.5 w-3.5" /> Upload Photo (JPG/PNG/WebP)
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
              </label>
              <input className="input text-xs" placeholder="Or paste image URL (optional)" value={form.photoUrl} onChange={(e) => { setForm({ ...form, photoUrl: e.target.value }); setPhotoPreview(e.target.value); }} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="label">Full Name *</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label">Email (Login ID) *</label><input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div>
              <label className="label">{editing ? 'New Password (optional reset)' : 'Login Password (min 8 chars)'}</label>
              <input type="text" minLength={8} className="input" placeholder={editing ? 'Leave blank to keep current' : 'Leave blank to auto-generate'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div><label className="label">Phone Number</label><input className="input" placeholder="+91 ..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">WhatsApp Number</label><input className="input" placeholder="+91 ..." value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} /></div>
            <div><label className="label">Aadhaar Number (12 digits)</label><input className="input font-mono" maxLength={14} placeholder="1234 5678 9012" value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /></div>
            <div>
              <label className="label">Blood Group</label>
              <select className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                <option value="">Select...</option>{BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div><label className="label">Nationality</label><input className="input" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} /></div>
            <div><label className="label">Height (cm)</label><input type="number" step="0.1" className="input" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} /></div>
            <div><label className="label">Weight (kg)</label><input type="number" step="0.1" className="input" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></div>
            <div>
              <label className="label">Position / Role Title</label>
              <select className="input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}>
                {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Current Belt</label>
              <select className="input" value={form.currentBeltId} onChange={(e) => setForm({ ...form, currentBeltId: e.target.value })}>
                <option value="">Select belt...</option>
                {belts.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            </div>
            <div><label className="label">Dan Level (if Black Belt)</label><input className="input" placeholder="e.g., 2nd Dan" value={form.danLevel} onChange={(e) => setForm({ ...form, danLevel: e.target.value })} /></div>
            <div><label className="label">Specialization</label><input className="input" placeholder="e.g., Poomsae, Sparring" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
            <div><label className="label">Qualifications</label><input className="input" value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} /></div>
            <div><label className="label">Experience</label><input className="input" placeholder="e.g., 5 years" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></div>
            <div><label className="label">Date of Birth</label><input type="date" className="input" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
            <div>
              <label className="label">Gender</label>
              <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div><label className="label">Taekwondo UID</label><input className="input font-mono" placeholder="e.g., IND-TKD-..." value={form.taekwondoUid} onChange={(e) => setForm({ ...form, taekwondoUid: e.target.value })} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><label className="label">Short Bio</label><textarea rows={2} className="input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
              <input type="checkbox" checked={form.publicVisible} onChange={(e) => setForm({ ...form, publicVisible: e.target.checked })} className="h-4 w-4 accent-brand-red" />
              Show on public Instructors page
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Instructor'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(creds)} onClose={() => setCreds(null)} title="Instructor Credentials" size="sm">
        {creds && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-brand-surface p-4 font-mono text-xs space-y-1">
              <div><strong>Email:</strong> {creds.email}</div>
              <div><strong>Temp Password:</strong> {creds.temporaryPassword}</div>
            </div>
            <button onClick={() => setCreds(null)} className="btn-primary w-full">Done</button>
          </div>
        )}
      </Modal>
    </div>
  );
}

const EMPTY_BATCH = { batchName: '', programType: 'General Taekwondo', trainingDays: ['Monday', 'Wednesday', 'Friday'], startTime: '17:00', endTime: '18:00', instructorId: '', capacity: 25, roomOrMat: 'Main Dojang' };

export function BatchesPage() {
  const toast = useToast();
  const [batches, setBatches] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_BATCH);

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/batches'), api.get('/instructors')])
      .then(([b, i]) => { setBatches(b.data.data || []); setInstructors(i.data.data || []); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openEdit = (b) => {
    setEditingId(b._id);
    setForm({
      batchName: b.batchName, programType: b.programType || 'General Taekwondo',
      trainingDays: b.trainingDays || [], startTime: b.startTime, endTime: b.endTime,
      instructorId: b.instructorId?._id || '', capacity: b.capacity || 25, roomOrMat: b.roomOrMat || 'Main Dojang',
    });
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches & Timetable"
        actions={<button onClick={() => { setEditingId(null); setForm(EMPTY_BATCH); setOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" /> Create Batch</button>}
      />
      {loading ? <LoadingState /> : batches.length === 0 ? <EmptyState icon={CalendarClock} title="No batches yet" /> : (
        <div className="table-wrap">
          <table className="w-full">
            <thead><tr><th className="table-th">Batch</th><th className="table-th">Days</th><th className="table-th">Time</th><th className="table-th">Instructor</th><th className="table-th">Students</th><th className="table-th text-right">Actions</th></tr></thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b._id}>
                  <td className="table-td"><div className="font-semibold">{b.batchName}</div><div className="text-xs text-neutral-500">{b.programType} • {b.roomOrMat}</div></td>
                  <td className="table-td">{b.trainingDays?.join(', ')}</td>
                  <td className="table-td text-brand-red font-bold">{b.startTime}–{b.endTime}</td>
                  <td className="table-td">{b.instructorId?.userId?.name || '—'}</td>
                  <td className="table-td">{b.studentIds?.length || 0}/{b.capacity}</td>
                  <td className="table-td text-right">
                    <div className="inline-flex gap-1.5">
                      <button onClick={() => openEdit(b)} className="btn-secondary px-2 py-1 text-xs"><Edit2 className="h-3.5 w-3.5" /></button>
                      <button onClick={async () => { if (window.confirm(`Delete batch "${b.batchName}"?`)) { await api.delete(`/batches/${b._id}`); toast.success('Batch deleted.'); load(); } }} className="btn-secondary px-2 py-1 text-brand-red"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? 'Edit Batch' : 'Create Batch'}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const payload = { ...form, instructorId: form.instructorId || null, capacity: Number(form.capacity) };
            if (editingId) { await api.put(`/batches/${editingId}`, payload); toast.success('Batch updated.'); }
            else { await api.post('/batches', payload); toast.success('Batch created.'); }
            setOpen(false); load();
          } catch (err) { toast.error(getErrorMessage(err)); }
        }} className="space-y-3">
          <input required className="input" placeholder="Batch Name" value={form.batchName} onChange={(e) => setForm({ ...form, batchName: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Program Type" value={form.programType} onChange={(e) => setForm({ ...form, programType: e.target.value })} />
            <input className="input" placeholder="Floor / Mat" value={form.roomOrMat} onChange={(e) => setForm({ ...form, roomOrMat: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="time" className="input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            <input type="time" className="input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            <input type="number" min="1" className="input" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </div>
          <select className="input" value={form.instructorId} onChange={(e) => setForm({ ...form, instructorId: e.target.value })}>
            <option value="">Unassigned Instructor</option>
            {instructors.map((i) => <option key={i._id} value={i._id}>{i.userId?.name}</option>)}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {DAYS_OF_WEEK.map((d) => (
              <button key={d} type="button" onClick={() => setForm((p) => ({ ...p, trainingDays: p.trainingDays.includes(d) ? p.trainingDays.filter((x) => x !== d) : [...p.trainingDays, d] }))} className={`rounded px-2.5 py-1 text-xs font-semibold border ${form.trainingDays.includes(d) ? 'bg-brand-red text-white border-brand-red' : 'border-neutral-300'}`}>{d.slice(0, 3)}</button>
            ))}
          </div>
          <button type="submit" className="btn-primary w-full">{editingId ? 'Save Changes' : 'Save Batch'}</button>
        </form>
      </Modal>
    </div>
  );
}
