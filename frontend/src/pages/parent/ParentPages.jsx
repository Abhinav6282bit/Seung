import React, { useEffect, useState } from 'react';
import { Bell, UsersRound } from 'lucide-react';
import { api } from '../../services/api';
import { formatDate, formatINR } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/common/CommonUI';

export function ParentDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/dashboard/parent').then((r) => setData(r.data.data)).catch(() => {}); }, []);
  if (!data) return <LoadingState />;
  return (
    <div className="space-y-6">
      <PageHeader title="Parent Dashboard" />
      {(!data.children || data.children.length === 0) ? <EmptyState icon={UsersRound} title="No linked children yet" /> : (
        <div className="grid gap-4 md:grid-cols-2">{data.children.map((c) => (
          <div key={c.student._id} className="card space-y-2 border-t-4 border-t-brand-red">
            <div className="flex justify-between"><strong>{c.student.personalDetails?.fullName}</strong><BeltBadge belt={c.student.currentBeltId} /></div>
            <p className="text-sm">Attendance: <strong>{c.attendance.percentage}%</strong> • Pending Fees: <strong className="text-brand-red">{formatINR(c.pendingFees.amount)}</strong></p>
          </div>
        ))}</div>
      )}
    </div>
  );
}

export function ParentChildSectionView({ section }) {
  const [children, setChildren] = useState([]); const [sid, setSid] = useState(''); const [detail, setDetail] = useState(null);
  const [notifs, setNotifs] = useState([]);
  useEffect(() => {
    api.get('/students').then((r) => { const l = r.data.data || []; setChildren(l); if (l[0]) setSid(l[0]._id); }).catch(() => {});
    if (section === 'notifications') api.get('/notifications').then((r) => setNotifs(r.data.data?.notifications || [])).catch(() => {});
  }, [section]);
  useEffect(() => { if (sid && section !== 'notifications') api.get(`/students/${sid}`).then((r) => setDetail(r.data.data)).catch(() => {}); }, [sid, section]);
  if (section === 'notifications') return <div className="space-y-4"><PageHeader title="Notifications" />{notifs.length === 0 ? <EmptyState icon={Bell} title="No notifications" /> : notifs.map((n) => <div key={n._id} className="card"><strong>{n.title}</strong><p className="text-sm text-neutral-600">{n.message}</p></div>)}</div>;
  if (!children.length) return <EmptyState icon={UsersRound} title="No linked children" />;
  return (
    <div className="space-y-5">
      <PageHeader title={`Child ${section}`} actions={<select value={sid} onChange={(e) => setSid(e.target.value)} className="input w-auto">{children.map((c) => <option key={c._id} value={c._id}>{c.personalDetails?.fullName}</option>)}</select>} />
      {!detail ? <LoadingState /> : (
        <div className="card text-sm space-y-2">
          {section === 'attendance' && detail.attendanceRecords.map((a) => <div key={a._id} className="flex justify-between"><span>{formatDate(a.sessionDate)}</span><StatusBadge status={a.status} /></div>)}
          {section === 'fees' && detail.feeRecords.map((f) => <div key={f._id} className="flex justify-between"><span>{f.feeMonth}</span><span>Due: {formatINR(f.amountDue)}</span></div>)}
          {section !== 'attendance' && section !== 'fees' && <div><strong>{detail.student.personalDetails?.fullName}</strong> — <BeltBadge belt={detail.student.currentBeltId} /></div>}
        </div>
      )}
    </div>
  );
}
