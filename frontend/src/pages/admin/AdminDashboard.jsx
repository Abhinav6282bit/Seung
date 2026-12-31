import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, GraduationCap, ClipboardCheck, IndianRupee, AlertCircle, Award, ArrowRight, Plus, Dumbbell, Clock } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api, getErrorMessage } from '../../services/api';
import { formatDate, formatINR } from '../../utils/formatters';
import { ErrorState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/common/CommonUI';

export function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try { setData((await api.get('/dashboard/admin')).data.data); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  if (loading) return <LoadingState message="Loading academy overview..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  const { stats, charts, recentPayments, dailyWorkoutPlans = [], upcomingExams, upcomingCompetitions, todayBatches, recentActivities } = data;
  return (
    <div className="space-y-6">
      <PageHeader title="Admin Dashboard" description="Live operational overview calculated directly from MongoDB Atlas."
        actions={<><Link to="/admin/students?new=1" className="btn-primary"><Plus className="h-4 w-4" /> Admit Student</Link><Link to="/admin/attendance" className="btn-dark"><ClipboardCheck className="h-4 w-4" /> Attendance</Link><Link to="/admin/fees" className="btn-secondary"><IndianRupee className="h-4 w-4" /> Fees</Link></>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={stats.totalStudents} icon={Users} accent="dark" />
        <StatCard label="Active Students" value={stats.activeStudents} icon={UserCheck} accent="emerald" />
        <StatCard label="Inactive Students" value={stats.inactiveStudents} icon={UserX} accent="dark" />
        <StatCard label="Instructors" value={stats.totalInstructors} icon={GraduationCap} accent="gold" />
        <StatCard label="Today's Attendance" value={`${stats.todayAttendance.percentage}%`} subtitle={`${stats.todayAttendance.present}/${stats.todayAttendance.total}`} icon={ClipboardCheck} accent="emerald" />
        <StatCard label="Monthly Collection" value={formatINR(stats.monthlyFeeCollection)} subtitle={stats.currentMonth} icon={IndianRupee} accent="gold" />
        <StatCard label="Pending Fees" value={formatINR(stats.pendingFees.amount)} subtitle={`${stats.pendingFees.count} invoice(s)`} icon={AlertCircle} accent="red" />
        <StatCard label="Upcoming Exams" value={stats.upcomingBeltExams} icon={Award} accent="red" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card"><h3 className="font-display text-lg font-bold uppercase">Monthly Fee Collection</h3><div className="mt-4 h-60">{charts.monthlyCollection.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={charts.monthlyCollection}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => formatINR(v)} /><Bar dataKey="amount" fill="#C62828" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-sm text-neutral-400">No payments yet.</div>}</div></div>
        <div className="card">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold uppercase">Weekly Attendance (%)</h3>
            {(() => {
              const rows = charts.weeklyAttendance || charts.attendanceTrends || [];
              const totalP = rows.reduce((a, r) => a + (r.present || 0), 0);
              const totalT = rows.reduce((a, r) => a + (r.total || 0), 0);
              return totalT > 0 ? (
                <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  Week Avg: {Math.round((totalP / totalT) * 100)}%
                </span>
              ) : null;
            })()}
          </div>
          <div className="mt-4 h-60">
            {(charts.weeklyAttendance || charts.attendanceTrends || []).length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklyAttendance || charts.attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip
                    cursor={{ fill: 'rgba(212, 175, 55, 0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-neutral-700 dark:bg-[#161b22]">
                          <p className="font-bold text-brand-black">{d.day} ({d.date})</p>
                          {d.total > 0 ? (
                            <div className="mt-1 space-y-0.5 text-neutral-600 dark:text-neutral-300">
                              <p>Attendance: <strong className="text-brand-gold">{d.percentage}%</strong></p>
                              <p>Present: <strong className="text-emerald-600">{d.present}</strong> &bull; Absent: <strong className="text-brand-red">{d.absent}</strong></p>
                            </div>
                          ) : (
                            <p className="mt-1 text-neutral-400">No attendance recorded</p>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {(charts.weeklyAttendance || charts.attendanceTrends).map((entry) => (
                      <Cell
                        key={entry.date}
                        fill={
                          entry.total === 0
                            ? 'rgba(148, 163, 184, 0.25)'
                            : entry.percentage >= 75
                              ? '#10B981'
                              : entry.percentage >= 50
                                ? '#D4AF37'
                                : '#C62828'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-neutral-400">No attendance marked yet.</div>
            )}
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-brand-red" /> Daily Workout Plans
            </h3>
            <Link to="/admin/workout-plans" className="text-xs font-semibold text-brand-red hover:underline flex items-center gap-1">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {dailyWorkoutPlans.length ? (
            <div className="mt-4 space-y-2.5">
              {dailyWorkoutPlans.map((plan) => (
                <div key={plan._id} className="rounded-lg border border-neutral-200 bg-brand-surface/50 p-3 text-sm dark:border-neutral-800">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-semibold text-brand-black ${plan.status === 'completed' ? 'line-through opacity-60' : ''}`}>{plan.title}</p>
                    <span className="badge shrink-0 bg-brand-black text-brand-gold dark:bg-brand-gold/20">{plan.focusArea}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-500">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {plan.durationMinutes} min</span>
                    {plan.exercises?.length > 0 && <span>&bull; {plan.exercises.length} drill(s)</span>}
                    {plan.createdBy?.name && <span>&bull; {plan.createdBy.name}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-neutral-400">No workout plan added for today.</p>
              <Link to="/admin/workout-plans" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-red hover:underline">
                <Plus className="h-3.5 w-3.5" /> Add today's workout plan
              </Link>
            </div>
          )}
        </div>
        <div className="card">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold uppercase">Recent Payments</h3>
            <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">{stats.currentMonth}</span>
          </div>
          {recentPayments.length ? (
            <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
              {recentPayments.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    {p.studentId?.serialNumber && (
                      <span className="inline-flex h-6 min-w-[1.75rem] shrink-0 items-center justify-center rounded bg-brand-black px-1 font-mono text-[10px] font-bold text-brand-gold">
                        #{p.studentId.serialNumber}
                      </span>
                    )}
                    <span className="truncate font-medium">{p.studentId?.personalDetails?.fullName || 'Student'}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatINR(p.amount)}</span>
                    {p.paymentStatus && <StatusBadge status={p.paymentStatus} />}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-neutral-400">No fee payments recorded for {stats.currentMonth} yet.</p>
          )}
        </div>
        <div className="card"><h3 className="font-display text-lg font-bold uppercase">Recent Activity</h3>{recentActivities.length ? recentActivities.slice(0, 5).map((a) => <div key={a._id} className="py-2 text-xs border-b border-neutral-100"><p className="font-semibold">{a.summary || a.action}</p><p className="text-neutral-400">{formatDate(a.createdAt)}</p></div>) : <p className="mt-4 text-sm text-neutral-400">No activity yet.</p>}</div>
      </div>
      {(todayBatches.length > 0 || upcomingExams.length > 0 || upcomingCompetitions.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card"><h3 className="font-display text-lg font-bold uppercase">Today's Classes</h3><div className="mt-3 space-y-2">{todayBatches.map((b) => <div key={b._id} className="flex justify-between rounded-lg bg-brand-surface p-3 text-sm"><span className="font-semibold">{b.batchName}</span><span className="text-brand-red font-bold">{b.startTime}–{b.endTime}</span></div>)}</div></div>
          <div className="card"><h3 className="font-display text-lg font-bold uppercase">Upcoming Events</h3><div className="mt-3 space-y-2">{upcomingExams.map((e) => <div key={e._id} className="text-sm"><StatusBadge status="scheduled" /> <strong className="ml-2">{e.examinationName}</strong> ({formatDate(e.examinationDate)})</div>)}{upcomingCompetitions.map((c) => <div key={c._id} className="text-sm"><StatusBadge status="upcoming" /> <strong className="ml-2">{c.name}</strong> ({formatDate(c.date)})</div>)}</div></div>
        </div>
      )}
    </div>
  );
}
