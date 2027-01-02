import React, { useEffect, useState } from 'react';
import { Award, Plus, CheckCircle2, Trophy, Edit2, Trash2, Calendar, MapPin, Users, Medal } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../../components/common/CommonUI';

const LEVELS = ['Club', 'District', 'State', 'National', 'International', 'Other'];
const AWARDS = ['Participant', 'Gold', 'Silver', 'Bronze', 'Winner', 'Runner-up', 'Best Fighter'];

const AWARD_STYLE = {
  Gold: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700',
  Silver: 'bg-neutral-200 text-neutral-800 border-neutral-300 dark:bg-neutral-700 dark:text-neutral-200 dark:border-neutral-600',
  Bronze: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-700',
  Winner: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700',
  'Runner-up': 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-700',
  'Best Fighter': 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700',
  Participant: 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
};

const emptyExamForm = () => ({
  examinationName: '',
  examinationDate: todayIsoDate(),
  location: 'SEUNG Taekwondo Academy, Chullimanoor',
  examiner: '',
  remarks: '',
  status: 'scheduled',
  studentIds: [],
});

const emptyChampForm = () => ({
  title: '',
  eventDate: todayIsoDate(),
  location: '',
  level: 'District',
  notes: '',
  participants: [],
});

export function BeltsAndExamsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManage = isAdmin || user?.role === 'instructor';
  const toast = useToast();

  const [tab, setTab] = useState('exams');
  const [loading, setLoading] = useState(true);
  const [belts, setBelts] = useState([]);
  const [exams, setExams] = useState([]);
  const [champs, setChamps] = useState([]);
  const [students, setStudents] = useState([]);

  // Belt Test modal state
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState(emptyExamForm());
  const [savingExam, setSavingExam] = useState(false);

  // Championship modal state
  const [champModalOpen, setChampModalOpen] = useState(false);
  const [editingChampId, setEditingChampId] = useState(null);
  const [champForm, setChampForm] = useState(emptyChampForm());
  const [savingChamp, setSavingChamp] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [b, e, c, s] = await Promise.all([
        api.get('/belts'),
        api.get('/belt-examinations'),
        api.get('/belt-examinations/championships'),
        api.get('/students', { params: { limit: 200 } }),
      ]);
      setBelts(b.data.data || []);
      setExams(e.data.data || []);
      setChamps(c.data.data || []);
      setStudents(s.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Belt Exam handlers
  const openCreateExam = () => {
    setEditingExamId(null);
    setExamForm(emptyExamForm());
    setExamModalOpen(true);
  };

  const openEditExam = (exam) => {
    setEditingExamId(exam._id);
    setExamForm({
      examinationName: exam.examinationName || '',
      examinationDate: exam.examinationDate ? new Date(exam.examinationDate).toISOString().slice(0, 10) : todayIsoDate(),
      location: exam.location || '',
      examiner: exam.examiner || '',
      remarks: exam.remarks || '',
      status: exam.status || 'scheduled',
      studentIds: (exam.results || []).map((r) => r.studentId?._id || r.studentId).filter(Boolean),
    });
    setExamModalOpen(true);
  };

  const saveExam = async (e) => {
    e.preventDefault();
    setSavingExam(true);
    try {
      if (editingExamId) {
        await api.put(`/belt-examinations/${editingExamId}`, examForm);
        toast.success('Belt test updated.');
      } else {
        await api.post('/belt-examinations', examForm);
        toast.success('Belt test scheduled.');
      }
      setExamModalOpen(false);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingExam(false);
    }
  };

  const toggleAllExamStudents = () => {
    const allIds = students.map((s) => s._id);
    setExamForm((p) => ({
      ...p,
      studentIds: p.studentIds.length === allIds.length ? [] : allIds,
    }));
  };

  // Championship handlers
  const openCreateChamp = () => {
    setEditingChampId(null);
    setChampForm(emptyChampForm());
    setChampModalOpen(true);
  };

  const openEditChamp = (champ) => {
    setEditingChampId(champ._id);
    setChampForm({
      title: champ.title || '',
      eventDate: champ.eventDate ? new Date(champ.eventDate).toISOString().slice(0, 10) : todayIsoDate(),
      location: champ.location || '',
      level: champ.level || 'District',
      notes: champ.notes || '',
      participants: (champ.participants || []).map((p) => ({
        studentId: p.studentId?._id || p.studentId,
        category: p.category || '',
        award: p.award || 'Participant',
        remarks: p.remarks || '',
      })),
    });
    setChampModalOpen(true);
  };

  const toggleChampStudent = (sid) => {
    setChampForm((prev) => {
      const exists = prev.participants.some((p) => p.studentId === sid);
      return {
        ...prev,
        participants: exists
          ? prev.participants.filter((p) => p.studentId !== sid)
          : [...prev.participants, { studentId: sid, category: '', award: 'Participant', remarks: '' }],
      };
    });
  };

  const updateChampParticipant = (sid, field, value) => {
    setChampForm((prev) => ({
      ...prev,
      participants: prev.participants.map((p) => (p.studentId === sid ? { ...p, [field]: value } : p)),
    }));
  };

  const saveChamp = async (e) => {
    e.preventDefault();
    setSavingChamp(true);
    try {
      if (editingChampId) {
        await api.put(`/belt-examinations/championships/${editingChampId}`, champForm);
        toast.success('Championship details updated.');
      } else {
        await api.post('/belt-examinations/championships', champForm);
        toast.success('Championship details added.');
      }
      setChampModalOpen(false);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingChamp(false);
    }
  };

  // Championship summary counts
  const allEntries = champs.flatMap((c) => c.participants || []);
  const goldCount = allEntries.filter((p) => p.award === 'Gold' || p.award === 'Winner').length;
  const silverCount = allEntries.filter((p) => p.award === 'Silver' || p.award === 'Runner-up').length;
  const bronzeCount = allEntries.filter((p) => p.award === 'Bronze').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Belt Tests & Champions"
        description="Schedule belt test dates, manage students attending exams, and record championship details."
        actions={canManage && (
          <div className="flex flex-wrap gap-2">
            {isAdmin && tab === 'exams' && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post('/belts/seed-defaults');
                    toast.success('11 default belts ready.');
                    load();
                  } catch (err) { toast.error(getErrorMessage(err)); }
                }}
                className="btn-secondary text-xs sm:text-sm"
              >
                Init 11 Belts
              </button>
            )}
            {tab === 'exams' ? (
              <button type="button" onClick={openCreateExam} className="btn-primary text-xs sm:text-sm">
                <Plus className="h-4 w-4" /> Add Belt Test
              </button>
            ) : (
              <button type="button" onClick={openCreateChamp} className="btn-gold text-xs sm:text-sm">
                <Plus className="h-4 w-4" /> Add Championship
              </button>
            )}
          </div>
        )}
      />

      {/* Tab Switcher */}
      <div className="grid max-w-md grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('exams')}
          className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider transition ${
            tab === 'exams'
              ? 'border-brand-red bg-brand-red text-white shadow-sm'
              : 'border-neutral-200 bg-white text-brand-black hover:border-brand-red/40 dark:border-neutral-800'
          }`}
        >
          <Award className="h-4 w-4" /> Belt Tests ({exams.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('champions')}
          className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider transition ${
            tab === 'champions'
              ? 'border-brand-black bg-brand-black text-brand-gold shadow-sm'
              : 'border-neutral-200 bg-white text-brand-black hover:border-brand-gold/50 dark:border-neutral-800'
          }`}
        >
          <Trophy className="h-4 w-4" /> Champions ({champs.length})
        </button>
      </div>

      {loading ? (
        <LoadingState />
      ) : tab === 'exams' ? (
        <div className="space-y-5">
          <div className="card p-4">
            <h3 className="mb-3 font-display text-base font-bold uppercase">Belt Levels ({belts.length})</h3>
            <div className="flex flex-wrap gap-2">
              {belts.map((b) => <BeltBadge key={b._id} belt={b} />)}
            </div>
          </div>

          {exams.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No belt tests scheduled yet"
              description="Click 'Add Belt Test' to set a test date and select the students attending."
            />
          ) : (
            exams.map((exam) => (
              <div key={exam._id} className="card space-y-4 border-t-4 border-t-brand-red">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-xl font-bold uppercase text-brand-black">{exam.examinationName}</h4>
                      <StatusBadge status={exam.status} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-red">
                        <Calendar className="h-3.5 w-3.5" /> Test Date: {formatDate(exam.examinationDate)}
                      </span>
                      {exam.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {exam.location}
                        </span>
                      )}
                      {exam.examiner && <span>Examiner: <strong>{exam.examiner}</strong></span>}
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Users className="h-3.5 w-3.5" /> {exam.results?.length || 0} student(s)
                      </span>
                    </div>
                    {exam.remarks && <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">{exam.remarks}</p>}
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => openEditExam(exam)} className="btn-secondary px-2.5 py-1.5 text-xs">
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm(`Delete belt test "${exam.examinationName}"?`)) {
                            await api.delete(`/belt-examinations/${exam._id}`);
                            load();
                          }
                        }}
                        className="btn-secondary px-2.5 py-1.5 text-xs text-brand-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {(exam.results || []).length === 0 ? (
                  <p className="text-xs text-neutral-400">No students added to this test yet. Click Edit to add students.</p>
                ) : (
                  <div className="space-y-2 sm:hidden">
                    {exam.results.map((r) => (
                      <div key={r.studentId?._id || Math.random()} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-brand-surface/40 p-2.5 dark:border-neutral-800">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {r.studentId?.serialNumber && (
                              <span className="inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded bg-brand-black px-1 font-mono text-[10px] font-bold text-brand-gold">
                                #{r.studentId.serialNumber}
                              </span>
                            )}
                            <p className="truncate text-sm font-semibold">{r.studentId?.personalDetails?.fullName || 'Student'}</p>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <BeltBadge belt={r.targetBeltId} size="sm" />
                            <StatusBadge status={r.result} />
                            {r.promotionConfirmed && <span className="badge bg-amber-100 text-amber-800">Promoted</span>}
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex shrink-0 flex-col gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await api.put(`/belt-examinations/${exam._id}/results`, { results: [{ studentId: r.studentId._id, result: 'passed' }] });
                                load();
                              }}
                              className="btn-secondary py-1 px-2 text-[11px] text-emerald-700"
                            >
                              Pass
                            </button>
                            {isAdmin && r.result === 'passed' && !r.promotionConfirmed && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.put(`/belt-examinations/${exam._id}/results`, { results: [{ studentId: r.studentId._id, result: 'passed', confirmPromotion: true }] });
                                  toast.success('Student promoted!');
                                  load();
                                }}
                                className="btn-gold py-1 px-2 text-[11px]"
                              >
                                Promote
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {(exam.results || []).length > 0 && (
                  <div className="table-wrap hidden sm:block">
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="table-th w-20">Att No</th>
                          <th className="table-th">Student Going to Test</th>
                          <th className="table-th">Current Belt</th>
                          <th className="table-th">Target Belt</th>
                          <th className="table-th">Result</th>
                          {canManage && <th className="table-th text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {exam.results.map((r) => (
                          <tr key={r.studentId?._id}>
                            <td className="table-td font-mono text-xs font-bold text-neutral-500">
                              #{r.studentId?.serialNumber ?? '—'}
                            </td>
                            <td className="table-td font-semibold">{r.studentId?.personalDetails?.fullName}</td>
                            <td className="table-td">{r.currentBeltId ? <BeltBadge belt={r.currentBeltId} /> : '—'}</td>
                            <td className="table-td">{r.targetBeltId ? <BeltBadge belt={r.targetBeltId} /> : '—'}</td>
                            <td className="table-td">
                              <StatusBadge status={r.result} />
                              {r.promotionConfirmed && <span className="badge ml-1 bg-amber-100 text-amber-800">Promoted</span>}
                            </td>
                            {canManage && (
                              <td className="table-td text-right">
                                <div className="inline-flex gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await api.put(`/belt-examinations/${exam._id}/results`, { results: [{ studentId: r.studentId._id, result: 'passed' }] });
                                      load();
                                    }}
                                    className="btn-secondary py-1 px-2 text-xs text-emerald-700"
                                  >
                                    Pass
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await api.put(`/belt-examinations/${exam._id}/results`, { results: [{ studentId: r.studentId._id, result: 'absent' }] });
                                      load();
                                    }}
                                    className="btn-secondary py-1 px-2 text-xs text-brand-red"
                                  >
                                    Absent
                                  </button>
                                  {isAdmin && r.result === 'passed' && !r.promotionConfirmed && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await api.put(`/belt-examinations/${exam._id}/results`, { results: [{ studentId: r.studentId._id, result: 'passed', confirmPromotion: true }] });
                                        toast.success('Student promoted!');
                                        load();
                                      }}
                                      className="btn-gold py-1 px-2 text-xs"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" /> Promote
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        /* ================= CHAMPIONS DETAILS TAB ================= */
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
            <div className="card p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Championships</p>
              <p className="mt-0.5 font-display text-xl font-bold text-brand-black sm:text-2xl">{champs.length}</p>
            </div>
            <div className="card p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Gold / Winner</p>
              <p className="mt-0.5 font-display text-xl font-bold text-amber-600 dark:text-amber-400 sm:text-2xl">{goldCount}</p>
            </div>
            <div className="card p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Silver / 2nd</p>
              <p className="mt-0.5 font-display text-xl font-bold text-neutral-600 dark:text-neutral-300 sm:text-2xl">{silverCount}</p>
            </div>
            <div className="card p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Bronze</p>
              <p className="mt-0.5 font-display text-xl font-bold text-orange-600 dark:text-orange-400 sm:text-2xl">{bronzeCount}</p>
            </div>
          </div>

          {champs.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No championship details added yet"
              description="Click 'Add Championship' to record event date, venue, participating students, and medals."
            />
          ) : (
            champs.map((c) => (
              <div key={c._id} className="card space-y-4 border-t-4 border-t-brand-gold">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-xl font-bold uppercase text-brand-black">{c.title}</h4>
                      <span className="badge bg-brand-black text-brand-gold">{c.level}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-brand-red">
                        <Calendar className="h-3.5 w-3.5" /> {formatDate(c.eventDate)}
                      </span>
                      {c.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {c.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Users className="h-3.5 w-3.5" /> {c.participants?.length || 0} student(s)
                      </span>
                    </div>
                    {c.notes && <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">{c.notes}</p>}
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => openEditChamp(c)} className="btn-secondary px-2.5 py-1.5 text-xs">
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (window.confirm(`Delete championship "${c.title}"?`)) {
                            await api.delete(`/belt-examinations/championships/${c._id}`);
                            load();
                          }
                        }}
                        className="btn-secondary px-2.5 py-1.5 text-xs text-brand-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {(c.participants || []).length === 0 ? (
                  <p className="text-xs text-neutral-400">No students listed yet. Click Edit to add participating students.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {c.participants.map((p, idx) => (
                      <div key={p.studentId?._id || idx} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-brand-surface/40 p-3 dark:border-neutral-800">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {p.studentId?.serialNumber && (
                              <span className="inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded bg-brand-black px-1 font-mono text-[10px] font-bold text-brand-gold">
                                #{p.studentId.serialNumber}
                              </span>
                            )}
                            <p className="truncate text-sm font-semibold">{p.studentId?.personalDetails?.fullName || 'Student'}</p>
                          </div>
                          {p.category && <p className="mt-0.5 truncate text-[11px] text-neutral-500">{p.category}</p>}
                          {p.remarks && <p className="mt-0.5 truncate text-[10px] text-neutral-400">{p.remarks}</p>}
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${AWARD_STYLE[p.award] || AWARD_STYLE.Participant}`}>
                          <Medal className="h-3 w-3" /> {p.award}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ================= ADD / EDIT BELT TEST MODAL ================= */}
      <Modal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={editingExamId ? 'Edit Belt Test' : 'Add Belt Test'}
        size="lg"
      >
        <form onSubmit={saveExam} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Belt Test Name *</label>
              <input
                required
                className="input"
                placeholder="e.g., January 2027 Belt Grading"
                value={examForm.examinationName}
                onChange={(e) => setExamForm({ ...examForm, examinationName: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Test Date *</label>
              <input
                required
                type="date"
                className="input"
                value={examForm.examinationDate}
                onChange={(e) => setExamForm({ ...examForm, examinationDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">Location / Venue</label>
              <input
                className="input"
                placeholder="Academy venue"
                value={examForm.location}
                onChange={(e) => setExamForm({ ...examForm, location: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Examiner Name</label>
              <input
                className="input"
                placeholder="Optional"
                value={examForm.examiner}
                onChange={(e) => setExamForm({ ...examForm, examiner: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={examForm.status} onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0">Students Going to Test ({examForm.studentIds.length} selected)</label>
              <button type="button" onClick={toggleAllExamStudents} className="text-xs font-semibold text-brand-red hover:underline">
                {examForm.studentIds.length === students.length ? 'Clear All' : 'Select All'}
              </button>
            </div>
            <div className="grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-800">
              {students.map((s) => {
                const checked = examForm.studentIds.includes(s._id);
                return (
                  <label
                    key={s._id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium ${checked ? 'border-brand-red bg-red-50 dark:bg-red-900/20' : 'border-neutral-200 dark:border-neutral-700'}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setExamForm((p) => ({
                        ...p,
                        studentIds: checked ? p.studentIds.filter((i) => i !== s._id) : [...p.studentIds, s._id],
                      }))}
                      className="accent-brand-red"
                    />
                    <span className="font-mono font-bold text-neutral-500">#{s.serialNumber ?? '—'}</span>
                    <span className="truncate font-semibold">{s.personalDetails?.fullName}</span>
                    {s.currentBeltId?.name && <span className="ml-auto shrink-0 text-[10px] text-neutral-400">{s.currentBeltId.name}</span>}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Notes / Instructions</label>
            <textarea
              rows={2}
              className="input"
              placeholder="Reporting time, dress code, fees, syllabus..."
              value={examForm.remarks}
              onChange={(e) => setExamForm({ ...examForm, remarks: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExamModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={savingExam} className="btn-primary">
              {savingExam ? 'Saving...' : (editingExamId ? 'Save Changes' : 'Save Belt Test')}
            </button>
          </div>
        </form>
      </Modal>

      {/* ================= ADD / EDIT CHAMPIONSHIP MODAL ================= */}
      <Modal
        open={champModalOpen}
        onClose={() => setChampModalOpen(false)}
        title={editingChampId ? 'Edit Championship Details' : 'Add Championship Details'}
        size="lg"
      >
        <form onSubmit={saveChamp} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Championship / Event Name *</label>
              <input
                required
                className="input"
                placeholder="e.g., Trivandrum District Championship"
                value={champForm.title}
                onChange={(e) => setChampForm({ ...champForm, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Event Date *</label>
              <input
                required
                type="date"
                className="input"
                value={champForm.eventDate}
                onChange={(e) => setChampForm({ ...champForm, eventDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Venue / Location</label>
              <input
                className="input"
                placeholder="Stadium / City"
                value={champForm.location}
                onChange={(e) => setChampForm({ ...champForm, location: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Level</label>
              <select className="input" value={champForm.level} onChange={(e) => setChampForm({ ...champForm, level: e.target.value })}>
                {LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Participating Students & Results ({champForm.participants.length} selected)</label>
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
              {students.map((s) => {
                const entry = champForm.participants.find((p) => p.studentId === s._id);
                return (
                  <div
                    key={s._id}
                    className={`rounded-lg border p-2.5 ${entry ? 'border-brand-gold bg-amber-50/40 dark:bg-amber-900/15' : 'border-neutral-200 dark:border-neutral-700'}`}
                  >
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={Boolean(entry)}
                        onChange={() => toggleChampStudent(s._id)}
                        className="accent-brand-red"
                      />
                      <span className="font-mono text-neutral-500">#{s.serialNumber ?? '—'}</span>
                      <span>{s.personalDetails?.fullName}</span>
                    </label>
                    {entry && (
                      <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        <input
                          className="input py-1.5 text-xs"
                          placeholder="Category / Weight"
                          value={entry.category}
                          onChange={(e) => updateChampParticipant(s._id, 'category', e.target.value)}
                        />
                        <select
                          className="input py-1.5 text-xs"
                          value={entry.award}
                          onChange={(e) => updateChampParticipant(s._id, 'award', e.target.value)}
                        >
                          {AWARDS.map((a) => <option key={a} value={a}>{a}</option>)}
                        </select>
                        <input
                          className="input py-1.5 text-xs"
                          placeholder="Notes (optional)"
                          value={entry.remarks}
                          onChange={(e) => updateChampParticipant(s._id, 'remarks', e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Event Notes</label>
            <textarea
              rows={2}
              className="input"
              placeholder="Reporting time, team details, highlights..."
              value={champForm.notes}
              onChange={(e) => setChampForm({ ...champForm, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setChampModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={savingChamp} className="btn-gold">
              {savingChamp ? 'Saving...' : (editingChampId ? 'Save Changes' : 'Save Championship')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
