import React, { useEffect, useState } from 'react';
import { ClipboardCheck, IndianRupee, Trophy, TrendingUp, Download } from 'lucide-react';
import { api, downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatINR, getAgeCategory } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/common/CommonUI';

export function StudentDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/dashboard/student').then((r) => setData(r.data.data)).catch(() => {}); }, []);
  if (!data) return <LoadingState />;
  if (!data.student) return <EmptyState title="Student profile not linked" />;
  const ageCat = getAgeCategory(data.student.personalDetails?.dateOfBirth);
  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome, ${data.student.personalDetails?.fullName}`} description={`Attendance No: #${data.student.serialNumber ?? '—'} • ID: ${data.student.studentId}${ageCat ? ` • ${ageCat.label} (${ageCat.age} yrs)` : ''}`} actions={<>{ageCat && <span className={`badge px-3 py-1 text-xs ${ageCat.color}`}>{ageCat.label}</span>}<BeltBadge belt={data.student.currentBeltId} size="lg" /></>} />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Attendance" value={`${data.attendance.percentage}%`} icon={ClipboardCheck} accent="emerald" />
        <StatCard label="Pending Fees" value={formatINR(data.fees.pendingAmount)} icon={IndianRupee} accent="red" />
        <StatCard label="Practice Logs" value={data.practiceRecords.length} icon={TrendingUp} accent="dark" />
        <StatCard label="Medals / Certs" value={`${data.medalsCount} / ${data.certificatesCount}`} icon={Trophy} accent="gold" />
      </div>
    </div>
  );
}

export function StudentSectionView({ section }) {
  const { user } = useAuth(); const sid = user?.studentProfile?._id;
  const [detail, setDetail] = useState(null); const [payments, setPayments] = useState([]);
  useEffect(() => {
    if (!sid) return;
    api.get(`/students/${sid}`).then((r) => setDetail(r.data.data)).catch(() => {});
    if (section === 'fees') api.get('/payments').then((r) => setPayments(r.data.data || [])).catch(() => {});
  }, [sid, section]);
  if (!sid) return <EmptyState title="No student profile linked" />;
  if (!detail) return <LoadingState />;
  if (section === 'attendance') return <div className="space-y-5"><PageHeader title="My Attendance" /><div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Date</th><th className="table-th">Status</th></tr></thead><tbody>{detail.attendanceRecords.map((a) => <tr key={a._id}><td className="table-td">{formatDate(a.sessionDate)}</td><td className="table-td"><StatusBadge status={a.status} /></td></tr>)}</tbody></table></div></div>;
  if (section === 'belts') return <div className="space-y-5"><PageHeader title="Belt Progression" actions={<BeltBadge belt={detail.student.currentBeltId} size="lg" />} /><div className="card space-y-2">{detail.beltHistory.map((h) => <div key={h._id} className="flex items-center gap-2"><BeltBadge belt={h.newBelt} /><span className="text-xs text-neutral-500">{formatDate(h.promotionDate)}</span></div>)}</div></div>;
  if (section === 'practice') return <div className="space-y-5"><PageHeader title="Practice Progression" /><div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Date</th><th className="table-th">Type</th><th className="table-th">Category</th><th className="table-th">Skill / Poomsae</th><th className="table-th">Score</th></tr></thead><tbody>{detail.practiceRecords.map((p) => <tr key={p._id}><td className="table-td">{formatDate(p.trainingDate)}</td><td className="table-td uppercase text-xs font-semibold">{p.practiceType || 'general'}</td><td className="table-td">{p.category}</td><td className="table-td">{p.skillName}</td><td className="table-td font-bold text-brand-red">{Number(p.score).toFixed(1)}/{p.practiceType === 'poomsae' ? 10 : 10}</td></tr>)}</tbody></table></div></div>;
  if (section === 'fees') {
    const feeRecords = detail.feeRecords || [];
    const totalPaid = feeRecords.reduce((sum, f) => sum + (Number(f.amountPaid) || 0), 0);
    const totalDue = feeRecords.reduce((sum, f) => sum + (Number(f.amountDue) || 0), 0);
    const formatMonthLabel = (ym) => {
      if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '—';
      const [y, m] = ym.split('-');
      const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${names[Number(m) - 1] || m} ${y}`;
    };
    return (
      <div className="space-y-6">
        <PageHeader title="Fees & Receipts" description="Your monthly fee status and payment receipts." />

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total Paid" value={formatINR(totalPaid)} icon={IndianRupee} accent="emerald" />
          <StatCard label="Pending / Due" value={formatINR(totalDue)} icon={IndianRupee} accent="red" />
          <StatCard label="Monthly Fee" value={formatINR(detail.student.monthlyFee ?? 0)} icon={IndianRupee} accent="dark" />
        </div>

        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold uppercase">Monthly Fee Status</h3>
          {feeRecords.length === 0 ? (
            <EmptyState icon={IndianRupee} title="No fee records yet" description="Your monthly fee entries will appear here once updated by your coach or admin." />
          ) : (
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">Month</th>
                    <th className="table-th text-right">Fee Amount</th>
                    <th className="table-th text-right">Paid</th>
                    <th className="table-th text-right">Due</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {feeRecords.map((f) => (
                    <tr key={f._id}>
                      <td className="table-td font-semibold">{formatMonthLabel(f.feeMonth)}</td>
                      <td className="table-td text-right">{formatINR(f.amount)}</td>
                      <td className="table-td text-right font-semibold text-emerald-700 dark:text-emerald-400">{formatINR(f.amountPaid)}</td>
                      <td className="table-td text-right font-semibold text-brand-red">{formatINR(f.amountDue)}</td>
                      <td className="table-td"><StatusBadge status={f.paymentStatus} /></td>
                      <td className="table-td text-xs text-neutral-500">{f.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card space-y-3">
          <h3 className="font-display text-lg font-bold uppercase">Official Payment Receipts</h3>
          {payments.length === 0 ? (
            <p className="text-sm text-neutral-400">No downloadable PDF receipts issued yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-lg bg-brand-surface p-3 text-sm">
                  <span><strong>{p.receiptNumber}</strong> — {formatINR(p.amount)}</span>
                  <button onClick={() => downloadBlob(`/payments/${p._id}/receipt`, `${p.receiptNumber}.pdf`)} className="btn-secondary py-1 text-xs">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  if (section === 'timetable') return <div className="card">{detail.student.batchId ? <div><strong>{detail.student.batchId.batchName}</strong><p className="text-brand-red font-bold">{detail.student.batchId.startTime}–{detail.student.batchId.endTime}</p></div> : 'No batch assigned'}</div>;
  if (section === 'achievements') return <div className="card space-y-2">{detail.certificates.map((c) => <div key={c._id} className="flex justify-between bg-brand-surface p-3 rounded-lg"><span>{c.certificateTitle}</span><button onClick={() => downloadBlob(`/certificates/${c._id}/download`, `${c.certificateNumber}.pdf`)} className="btn-secondary py-1 text-xs">PDF</button></div>)}{detail.medals.map((m) => <div key={m._id} className="bg-brand-surface p-3 rounded-lg uppercase font-semibold">{m.medalType} — {m.category}</div>)}</div>;
  return <div className="space-y-4"><PageHeader title="Announcements" /></div>;
}
