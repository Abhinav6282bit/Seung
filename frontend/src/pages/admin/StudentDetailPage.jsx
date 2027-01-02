import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck, TrendingUp, Trophy, FileBadge2, UserPlus } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatINR, getAgeCategory, maskAadhaar } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { ErrorState, LoadingState, Modal, PageHeader, StatCard, StatusBadge } from '../../components/common/CommonUI';

export function StudentDetailPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const backPath = isAdmin ? '/admin/students' : '/instructor/students';
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('personal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [parentModal, setParentModal] = useState(false);
  const [parentForm, setParentForm] = useState({ name: '', email: '', phone: '' });

  const load = async () => { setLoading(true); try { setData((await api.get(`/students/${id}`)).data.data); } catch (e) { setError(getErrorMessage(e)); } finally { setLoading(false); } };
  useEffect(() => { load(); }, [id]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  const { student, attendanceSummary, attendanceRecords, beltHistory, practiceRecords, feeRecords, certificates, medals } = data;
  const ageCat = getAgeCategory(student.personalDetails?.dateOfBirth);

  return (
    <div className="space-y-6">
      <Link to={backPath} className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-brand-red"><ArrowLeft className="h-4 w-4" /> Back to Students</Link>
      <PageHeader title={student.personalDetails?.fullName} description={`Attendance / Serial No: #${student.serialNumber ?? '—'} • ID: ${student.studentId}${ageCat ? ` • ${ageCat.label} (${ageCat.age} yrs)` : ''}`} actions={<>{ageCat && <span className={`badge px-3 py-1 text-xs ${ageCat.color}`}>{ageCat.label}</span>}<BeltBadge belt={student.currentBeltId} size="lg" /><StatusBadge status={student.status} />{isAdmin && <button onClick={() => setParentModal(true)} className="btn-secondary"><UserPlus className="h-4 w-4" /> Link Parent</button>}</>} />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Attendance" value={`${attendanceSummary.percentage}%`} icon={ClipboardCheck} accent="emerald" />
        <StatCard label="Practice Logs" value={practiceRecords.length} icon={TrendingUp} accent="dark" />
        <StatCard label="Certificates" value={certificates.length} icon={FileBadge2} accent="gold" />
        <StatCard label="Medals" value={medals.length} icon={Trophy} accent="red" />
      </div>
      <div className="flex flex-wrap gap-2">{(isAdmin ? ['personal', 'attendance', 'fees', 'belts', 'practice', 'achievements'] : ['personal', 'attendance', 'belts', 'practice', 'achievements']).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-2 text-xs font-bold uppercase ${tab === t ? 'bg-brand-black text-brand-gold' : 'bg-white text-neutral-600'}`}>{t}</button>)}</div>
      {tab === 'personal' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card space-y-2 text-sm">
            <h3 className="font-display text-lg font-bold uppercase mb-2">Personal & Identification</h3>
            <p><strong>Attendance / Serial No:</strong> #{student.serialNumber ?? '—'}</p>
            <p><strong>Email:</strong> {student.personalDetails?.email}</p>
            <p><strong>Phone:</strong> {student.personalDetails?.contactNumber || '—'}</p>
            <p><strong>WhatsApp:</strong> {student.personalDetails?.whatsappNumber || '—'}</p>
            <p><strong>Aadhaar Number:</strong> <span className="font-mono">{student.personalDetails?.aadhaarNumber ? maskAadhaar(student.personalDetails.aadhaarNumber) : '—'}</span></p>
            <p><strong>Date of Birth:</strong> {formatDate(student.personalDetails?.dateOfBirth)}</p>
            <p><strong>Gender:</strong> <span className="capitalize">{String(student.personalDetails?.gender || '').replace(/_/g, ' ')}</span></p>
            <p><strong>Nationality:</strong> {student.personalDetails?.nationality || 'Indian'}</p>
            <p><strong>School / Occupation:</strong> {student.personalDetails?.schoolOrOccupation || '—'}</p>
          </div>
          <div className="card space-y-2 text-sm">
            <h3 className="font-display text-lg font-bold uppercase mb-2">Physical, Address & Guardian</h3>
            <p><strong>Blood Group:</strong> {student.personalDetails?.bloodGroup || '—'}</p>
            <p><strong>Height / Weight:</strong> {student.personalDetails?.heightCm ? `${student.personalDetails.heightCm} cm` : '—'} / {student.personalDetails?.weightKg ? `${student.personalDetails.weightKg} kg` : '—'}</p>
            <p><strong>Dobok Size:</strong> {student.personalDetails?.dobokSize ? `${student.personalDetails.dobokSize} cm` : '—'}</p>
            <p><strong>Medical Conditions:</strong> {student.personalDetails?.medicalConditions || 'None reported'}</p>
            <p><strong>Address:</strong> {[student.personalDetails?.address, student.personalDetails?.city, student.personalDetails?.state, student.personalDetails?.pinCode].filter(Boolean).join(', ') || '—'}</p>
            <p><strong>Guardian:</strong> {student.guardianDetails?.name || '—'} ({student.guardianDetails?.contactNumber || '—'})</p>
            <p><strong>Guardian Email:</strong> {student.guardianDetails?.email || '—'}</p>
          </div>
        </div>
      )}
      {tab === 'attendance' && <div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Date</th><th className="table-th">Batch</th><th className="table-th">Status</th></tr></thead><tbody>{attendanceRecords.map((a) => <tr key={a._id}><td className="table-td">{formatDate(a.sessionDate)}</td><td className="table-td">{a.batchId?.batchName}</td><td className="table-td"><StatusBadge status={a.status} /></td></tr>)}</tbody></table></div>}
      {tab === 'fees' && <div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Month</th><th className="table-th">Paid</th><th className="table-th">Due</th><th className="table-th">Status</th></tr></thead><tbody>{feeRecords.map((f) => <tr key={f._id}><td className="table-td font-semibold">{f.feeMonth}</td><td className="table-td text-emerald-700">{formatINR(f.amountPaid)}</td><td className="table-td text-brand-red">{formatINR(f.amountDue)}</td><td className="table-td"><StatusBadge status={f.paymentStatus} /></td></tr>)}</tbody></table></div>}
      {tab === 'belts' && <div className="card space-y-3">{beltHistory.map((h) => <div key={h._id} className="flex items-center gap-3"><BeltBadge belt={h.newBelt} /><span className="text-xs text-neutral-500">{formatDate(h.promotionDate)} — {h.remarks}</span></div>)}</div>}
      {tab === 'practice' && <div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Date</th><th className="table-th">Category</th><th className="table-th">Skill</th><th className="table-th">Score</th></tr></thead><tbody>{practiceRecords.map((p) => <tr key={p._id}><td className="table-td">{formatDate(p.trainingDate)}</td><td className="table-td">{p.category}</td><td className="table-td font-semibold">{p.skillName}</td><td className="table-td font-bold text-brand-red">{p.score}/5</td></tr>)}</tbody></table></div>}
      {tab === 'achievements' && <div className="card space-y-2">{certificates.map((c) => <div key={c._id} className="flex justify-between items-center text-sm bg-brand-surface p-3 rounded-lg"><span>{c.certificateTitle} ({c.certificateNumber})</span><button onClick={() => downloadBlob(`/certificates/${c._id}/download`, `${c.certificateNumber}.pdf`)} className="btn-secondary text-xs py-1">PDF</button></div>)}{medals.map((m) => <div key={m._id} className="text-sm bg-brand-surface p-3 rounded-lg uppercase font-semibold">{m.medalType} — {m.category}</div>)}</div>}
      <Modal open={parentModal} onClose={() => setParentModal(false)} title="Link Parent" size="sm">
        <form onSubmit={async (e) => { e.preventDefault(); try { const r = await api.post(`/students/${id}/link-parent`, parentForm); toast.success(r.data.data?.credentials ? `Temp password: ${r.data.data.credentials.temporaryPassword}` : 'Parent linked.'); setParentModal(false); } catch (err) { toast.error(getErrorMessage(err)); } }} className="space-y-3">
          <input required className="input" placeholder="Parent Name" value={parentForm.name} onChange={(e) => setParentForm({ ...parentForm, name: e.target.value })} />
          <input required type="email" className="input" placeholder="Parent Email" value={parentForm.email} onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })} />
          <input className="input" placeholder="Phone" value={parentForm.phone} onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })} />
          <button type="submit" className="btn-primary w-full">Link Parent</button>
        </form>
      </Modal>
    </div>
  );
}
