import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Award, Plus, CheckCircle2, CalendarRange, Check, X } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../../components/common/CommonUI';

export function AttendancePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [sessionDate, setSessionDate] = useState(todayIsoDate());
  const [roster, setRoster] = useState([]);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const viewAttendancePath = user?.role === 'admin' ? '/admin/view-attendance' : '/instructor/view-attendance';

  const loadRoster = async () => {
    setLoading(true);
    try {
      const students = (await api.get('/attendance/roster', { params: { sessionDate } })).data.data?.students || [];
      setRoster(students);
      setMarks(Object.fromEntries(students.map((s) => {
        const existingStatus = s.existingAttendance?.status;
        return [s._id, existingStatus === 'absent' ? 'absent' : 'present'];
      })));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRoster(); }, [sessionDate]);

  const unsavedCount = roster.filter((s) => !s.existingAttendance).length;
  const savedCount = roster.length - unsavedCount;
  const presentCount = roster.filter((s) => {
    const st = s.existingAttendance ? s.existingAttendance.status : marks[s._id];
    return st === 'present' || st === 'late';
  }).length;
  const absentCount = roster.filter((s) => {
    const st = s.existingAttendance ? s.existingAttendance.status : marks[s._id];
    return st === 'absent';
  }).length;

  const save = async () => {
    const records = roster
      .filter((s) => !s.existingAttendance)
      .map((s) => ({ studentId: s._id, status: marks[s._id] === 'absent' ? 'absent' : 'present', remarks: '' }));
    if (!records.length) return toast.info('All students are already saved for this date. Click Present / Absent on any row to update.');
    setSaving(true);
    try {
      const res = await api.post('/attendance', { batchId: null, sessionDate, records });
      toast.success(res.data?.message || `Attendance saved for ${records.length} student(s).`);
      loadRoster();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (student, targetStatus) => {
    const existing = student.existingAttendance;
    if (!existing) {
      setMarks((p) => ({ ...p, [student._id]: targetStatus }));
      return;
    }
    const normalizedCurrent = existing.status === 'absent' ? 'absent' : 'present';
    if (normalizedCurrent === targetStatus) return;
    setUpdatingId(student._id);
    try {
      const res = await api.put(`/attendance/${existing._id}`, {
        status: targetStatus,
        reason: targetStatus === 'present' ? 'Updated on arrival (late)' : 'Updated to absent',
      });
      setRoster((prev) => prev.map((row) => (
        row._id === student._id
          ? { ...row, existingAttendance: { ...row.existingAttendance, status: targetStatus } }
          : row
      )));
      toast.success(res.data?.message || `${student.personalDetails?.fullName} updated to ${targetStatus}.`);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setUpdatingId(null);
    }
  };

  const markAllPresentUnsaved = () => {
    setMarks((prev) => {
      const next = { ...prev };
      roster.forEach((s) => {
        if (!s.existingAttendance) next[s._id] = 'present';
      });
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mark Attendance"
        description="Daily attendance with Present / Absent only. Click any student's status anytime on the same day to update if they arrive late."
        actions={
          <Link to={viewAttendancePath} className="btn-secondary">
            <CalendarRange className="h-4 w-4" /> View Attendance
          </Link>
        }
      />

      <div className="card space-y-3 p-3.5 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:gap-3">
            <div>
              <label className="label mb-1">Training Date</label>
              <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="input w-full sm:w-44" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              {unsavedCount > 0 && (
                <button type="button" onClick={markAllPresentUnsaved} className="btn-secondary px-3 py-2 text-xs sm:text-sm">
                  <Check className="h-4 w-4" /> All Present
                </button>
              )}
              <button type="button" onClick={save} disabled={saving || unsavedCount === 0} className={`btn-primary px-3 py-2 text-xs sm:text-sm ${unsavedCount === 0 ? 'col-span-2' : ''}`}>
                <ClipboardCheck className="h-4 w-4" />
                {saving ? 'Saving...' : unsavedCount > 0 ? `Save (${unsavedCount})` : 'All Saved'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold sm:flex sm:items-center sm:gap-2 sm:text-xs">
            <span className="rounded-lg bg-emerald-100 px-2 py-1 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              P: {presentCount}
            </span>
            <span className="rounded-lg bg-red-100 px-2 py-1 text-red-800 dark:bg-red-900/40 dark:text-red-300">
              A: {absentCount}
            </span>
            <span className="rounded-lg bg-neutral-200 px-2 py-1 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              {savedCount}/{roster.length} Saved
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : roster.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No active students found" />
      ) : (
        <>
          {/* Compact Mobile App List View */}
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white divide-y divide-neutral-100 sm:hidden dark:border-neutral-800 dark:divide-neutral-800">
            {roster.map((s, idx) => {
              const ex = s.existingAttendance;
              const currentStatus = ex ? (ex.status === 'absent' ? 'absent' : 'present') : (marks[s._id] === 'absent' ? 'absent' : 'present');
              const isUpdating = updatingId === s._id;
              return (
                <div key={s._id} className="flex items-center justify-between gap-2.5 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-7 min-w-[2rem] shrink-0 items-center justify-center rounded-lg bg-brand-black px-1.5 font-mono text-[11px] font-bold text-brand-gold">
                      #{s.serialNumber ?? idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold leading-tight text-brand-black">{s.personalDetails?.fullName}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-neutral-500">
                        <span className="truncate">{s.currentBeltId?.name || 'No belt'}</span>
                        <span className="text-neutral-300">&bull;</span>
                        {isUpdating ? (
                          <span className="text-neutral-400">Saving...</span>
                        ) : ex ? (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Saved</span>
                        ) : (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">Unsaved</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleToggle(s, 'present')}
                      aria-label={`Mark ${s.personalDetails?.fullName} present`}
                      className={`inline-flex h-9 w-11 items-center justify-center rounded-xl border text-xs font-bold transition active:scale-95 ${
                        currentStatus === 'present'
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400'
                      }`}
                    >
                      P
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleToggle(s, 'absent')}
                      aria-label={`Mark ${s.personalDetails?.fullName} absent`}
                      className={`inline-flex h-9 w-11 items-center justify-center rounded-xl border text-xs font-bold transition active:scale-95 ${
                        currentStatus === 'absent'
                          ? 'border-brand-red bg-brand-red text-white shadow-sm'
                          : 'border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400'
                      }`}
                    >
                      A
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="table-wrap hidden sm:block">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th w-24">Att No</th>
                  <th className="table-th">Student</th>
                  <th className="table-th">Belt</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Record</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((s, idx) => {
                  const ex = s.existingAttendance;
                  const currentStatus = ex ? (ex.status === 'absent' ? 'absent' : 'present') : (marks[s._id] === 'absent' ? 'absent' : 'present');
                  const isUpdating = updatingId === s._id;
                  return (
                    <tr key={s._id}>
                      <td className="table-td">
                        <span className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-lg bg-brand-black px-2 font-mono text-xs font-bold text-brand-gold">
                          #{s.serialNumber ?? idx + 1}
                        </span>
                      </td>
                      <td className="table-td font-semibold">{s.personalDetails?.fullName}</td>
                      <td className="table-td"><BeltBadge belt={s.currentBeltId} /></td>
                      <td className="table-td">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleToggle(s, 'present')}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                              currentStatus === 'present'
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                : 'border-neutral-300 text-neutral-600 hover:border-emerald-500 hover:text-emerald-600 dark:border-neutral-700 dark:text-neutral-300'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" /> Present
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleToggle(s, 'absent')}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                              currentStatus === 'absent'
                                ? 'border-brand-red bg-brand-red text-white shadow-sm'
                                : 'border-neutral-300 text-neutral-600 hover:border-brand-red hover:text-brand-red dark:border-neutral-700 dark:text-neutral-300'
                            }`}
                          >
                            <X className="h-3.5 w-3.5" /> Absent
                          </button>
                        </div>
                      </td>
                      <td className="table-td text-right text-xs">
                        {isUpdating ? (
                          <span className="text-neutral-400">Updating...</span>
                        ) : ex ? (
                          <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Saved</span>
                        ) : (
                          <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Not saved</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export { BeltsAndExamsPage } from './BeltsAndExamsPage.jsx';
export { PracticeProgressPage } from './PracticeProgressPage.jsx';
