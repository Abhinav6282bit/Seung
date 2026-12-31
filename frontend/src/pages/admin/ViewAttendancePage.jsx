import React, { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Users, CheckCircle2, Percent, Search, Download } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { todayIsoDate } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, PageHeader, StatCard } from '../../components/common/CommonUI';

function getMonthStartIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

function getLastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: fmt(start), to: fmt(end) };
}

function getDaysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function ViewAttendancePage() {
  const toast = useToast();
  const [from, setFrom] = useState(getMonthStartIso());
  const [to, setTo] = useState(todayIsoDate());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState({ totalStudents: 0, totalSessions: 0, totalPresentMarks: 0, totalAbsentMarks: 0, averagePercentage: 0 });
  const [rows, setRows] = useState([]);

  const loadSummary = async (fromDate = from, toDate = to) => {
    setLoading(true);
    try {
      const res = await api.get('/attendance/summary', { params: { from: fromDate, to: toDate } });
      const data = res.data?.data || {};
      setOverview(data.overview || { totalStudents: 0, totalSessions: 0, totalPresentMarks: 0, totalAbsentMarks: 0, averagePercentage: 0 });
      setRows(data.rows || []);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (from && to && from <= to) loadSummary(from, to);
  }, [from, to]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => (
      String(r.fullName || '').toLowerCase().includes(q)
      || String(r.studentId || '').toLowerCase().includes(q)
      || `#${r.serialNumber}`.includes(q)
      || String(r.serialNumber) === q
    ));
  }, [rows, search]);

  const applyPreset = (preset) => {
    if (preset === 'this_month') {
      setFrom(getMonthStartIso());
      setTo(todayIsoDate());
    } else if (preset === 'last_month') {
      const range = getLastMonthRange();
      setFrom(range.from);
      setTo(range.to);
    } else if (preset === 'last_30') {
      setFrom(getDaysAgoIso(29));
      setTo(todayIsoDate());
    } else if (preset === 'this_year') {
      setFrom(`${new Date().getFullYear()}-01-01`);
      setTo(todayIsoDate());
    }
  };

  const exportCsv = () => {
    const header = ['Att No', 'Student ID', 'Student Name', 'Belt', 'Present Classes', 'Absent Classes', 'Total Classes', 'Attendance %'];
    const lines = filteredRows.map((r) => [
      `#${r.serialNumber}`,
      r.studentId || '',
      `"${String(r.fullName || '').replace(/"/g, '""')}"`,
      r.currentBelt?.name || '',
      r.presentClasses,
      r.absentClasses,
      r.totalClasses,
      `${r.percentage}%`,
    ].join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${from}_to_${to}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="View Attendance"
        description="Check each student's present classes, total classes, and attendance percentage for any date period."
        actions={
          <button type="button" onClick={exportCsv} disabled={filteredRows.length === 0} className="btn-secondary">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        }
      />

      <div className="card space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label">From Date</label>
            <input type="date" className="input w-44" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label">To Date</label>
            <input type="date" className="input w-44" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="relative flex-1 min-w-[200px]">
            <label className="label">Search Student</label>
            <Search className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 text-neutral-400" />
            <input
              type="text"
              className="input pl-9"
              placeholder="Name, ID, or #Att No..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applyPreset('this_month')} className="btn-secondary py-1.5 px-3 text-xs">This Month</button>
          <button type="button" onClick={() => applyPreset('last_month')} className="btn-secondary py-1.5 px-3 text-xs">Last Month</button>
          <button type="button" onClick={() => applyPreset('last_30')} className="btn-secondary py-1.5 px-3 text-xs">Last 30 Days</button>
          <button type="button" onClick={() => applyPreset('this_year')} className="btn-secondary py-1.5 px-3 text-xs">This Year</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Students" value={overview.totalStudents} icon={Users} accent="dark" />
        <StatCard label="Class Days Recorded" value={overview.totalSessions} icon={CalendarRange} accent="dark" />
        <StatCard label="Total Present Marks" value={overview.totalPresentMarks} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Average Attendance" value={`${overview.averagePercentage}%`} icon={Percent} accent="red" />
      </div>

      {loading ? (
        <LoadingState />
      ) : filteredRows.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No students match your filter" />
      ) : (
        <div className="table-wrap">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th w-24">Att No</th>
                <th className="table-th">Student Name</th>
                <th className="table-th">Belt</th>
                <th className="table-th text-center">Present</th>
                <th className="table-th text-center">Absent</th>
                <th className="table-th text-center">Total Classes</th>
                <th className="table-th min-w-[190px]">Percentage</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => {
                const pctColor = r.totalClasses === 0
                  ? 'bg-neutral-300 dark:bg-neutral-700'
                  : r.percentage >= 75
                    ? 'bg-emerald-500'
                    : r.percentage >= 50
                      ? 'bg-amber-500'
                      : 'bg-brand-red';
                const pctText = r.totalClasses === 0
                  ? 'text-neutral-500'
                  : r.percentage >= 75
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : r.percentage >= 50
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-brand-red';
                return (
                  <tr key={r._id}>
                    <td className="table-td">
                      <span className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-lg bg-brand-black px-2 font-mono text-xs font-bold text-brand-gold">
                        #{r.serialNumber}
                      </span>
                    </td>
                    <td className="table-td">
                      <div className="font-semibold">{r.fullName}</div>
                      <div className="text-[11px] text-neutral-500">{r.studentId}</div>
                    </td>
                    <td className="table-td"><BeltBadge belt={r.currentBelt} /></td>
                    <td className="table-td text-center font-semibold text-emerald-700 dark:text-emerald-400">{r.presentClasses}</td>
                    <td className="table-td text-center font-semibold text-brand-red">{r.absentClasses}</td>
                    <td className="table-td text-center font-semibold">{r.totalClasses}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                          <div className={`h-full rounded-full transition-all ${pctColor}`} style={{ width: `${r.totalClasses === 0 ? 0 : r.percentage}%` }} />
                        </div>
                        <span className={`w-11 text-right text-xs font-bold ${pctText}`}>
                          {r.totalClasses === 0 ? '—' : `${r.percentage}%`}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
