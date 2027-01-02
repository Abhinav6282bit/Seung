import React, { useEffect, useState } from 'react';
import { Swords, Shield, Plus, Trash2, Trophy, Shuffle, Users, CheckCircle2, Printer, GitBranch, LayoutGrid } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../../components/common/CommonUI';
import { TournamentBracket } from '../../components/common/TournamentBracket';

const WEIGHT_CATEGORIES = [
  'Sub-Junior (-25 kg)', 'Sub-Junior (-30 kg)', 'Sub-Junior (-35 kg)',
  'Cadet (-33 kg)', 'Cadet (-37 kg)', 'Cadet (-41 kg)', 'Cadet (-45 kg)', 'Cadet (-49 kg)', 'Cadet (-53 kg)',
  'Junior (-45 kg)', 'Junior (-48 kg)', 'Junior (-51 kg)', 'Junior (-55 kg)', 'Junior (-59 kg)', 'Junior (-63 kg)',
  'Fin (-54 kg)', 'Fly (-58 kg)', 'Bantam (-63 kg)', 'Feather (-68 kg)',
  'Light (-74 kg)', 'Welter (-80 kg)', 'Middle (-87 kg)', 'Heavy (+87 kg)',
  'Open / Mixed Weight',
];

const POOMSAE_NAMES = [
  'Taegeuk 1 (Il Jang)', 'Taegeuk 2 (I Jang)', 'Taegeuk 3 (Sam Jang)', 'Taegeuk 4 (Sa Jang)',
  'Taegeuk 5 (Oh Jang)', 'Taegeuk 6 (Yuk Jang)', 'Taegeuk 7 (Chil Jang)', 'Taegeuk 8 (Pal Jang)',
  'Koryo', 'Keumgang', 'Taebaek', 'Pyongwon', 'Basic Form / Kibon',
];

const POOMSAE_CATEGORIES = ['Individual', 'Pair', 'Team', 'Traditional', 'Freestyle'];

function ScoreStepper({ color, label, corner, onUpdate, disabled }) {
  const isRed = color === 'red';
  return (
    <div className={`flex-1 rounded-xl border p-3.5 ${isRed ? 'border-red-200 bg-red-50/60' : 'border-blue-200 bg-blue-50/60'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[10px] font-bold uppercase tracking-widest ${isRed ? 'text-brand-red' : 'text-blue-700'}`}>{label}</span>
        {corner.serialNumber && <span className="font-mono text-[10px] font-bold text-neutral-500">#{corner.serialNumber}</span>}
      </div>
      <p className="mt-0.5 truncate font-display text-base font-bold text-brand-black">{corner.name || 'TBD'}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className={`font-display text-3xl font-bold ${isRed ? 'text-brand-red' : 'text-blue-700'}`}>{corner.score ?? 0}</div>
        <div className="flex flex-wrap gap-1">
          {[1, 2, 3].map((pts) => (
            <button
              key={pts}
              type="button"
              disabled={disabled}
              onClick={() => onUpdate({ score: (corner.score || 0) + pts })}
              className={`rounded px-2 py-1 text-xs font-bold text-white transition disabled:opacity-40 ${isRed ? 'bg-brand-red hover:bg-red-800' : 'bg-blue-600 hover:bg-blue-800'}`}
            >
              +{pts}
            </button>
          ))}
          <button
            type="button"
            disabled={disabled || (corner.score || 0) <= 0}
            onClick={() => onUpdate({ score: Math.max(0, (corner.score || 0) - 1) })}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs font-bold text-neutral-700 disabled:opacity-40"
          >
            -1
          </button>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-600">
        <span>Gam-Jeom (Penalties): <strong>{corner.gamJeom || 0}</strong></span>
        <div className="flex gap-1">
          <button type="button" disabled={disabled} onClick={() => onUpdate({ gamJeom: (corner.gamJeom || 0) + 1 })} className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-bold text-amber-800 disabled:opacity-40">+GJ</button>
          <button type="button" disabled={disabled || !(corner.gamJeom > 0)} onClick={() => onUpdate({ gamJeom: Math.max(0, (corner.gamJeom || 0) - 1) })} className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-neutral-600 disabled:opacity-40">-</button>
        </div>
      </div>
    </div>
  );
}

export function PracticeProgressPage() {
  const toast = useToast();
  const [mode, setMode] = useState('sparring'); // 'sparring' | 'poomsae'
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sparring state
  const [fixtures, setFixtures] = useState([]);
  const [fixtureView, setFixtureView] = useState('bracket');
  const [scoringTarget, setScoringTarget] = useState(null);
  const [fixForm, setFixForm] = useState({
    title: 'Sparring Practice',
    sessionDate: todayIsoDate(),
    weightCategory: WEIGHT_CATEGORIES[0],
    customWeight: '',
    method: 'knockout',
    participantIds: [],
    redStudentId: '',
    blueStudentId: '',
  });

  // Poomsae state
  const [poomsaeList, setPoomsaeList] = useState([]);
  const [poomsaeForm, setPoomsaeForm] = useState({
    studentId: '',
    skillName: POOMSAE_NAMES[0],
    customPoomsae: '',
    category: POOMSAE_CATEGORIES[0],
    accuracyScore: 3.0,
    presentationScore: 4.5,
    totalScore: 7.5,
    remarks: '',
    trainingDate: todayIsoDate(),
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, fRes, pRes] = await Promise.all([
        api.get('/students', { params: { status: 'active', limit: 200 } }),
        api.get('/practice-progress/fixtures'),
        api.get('/practice-progress/all', { params: { practiceType: 'poomsae' } }),
      ]);
      const stus = sRes.data.data || [];
      setStudents(stus);
      if (stus[0] && !poomsaeForm.studentId) {
        setPoomsaeForm((prev) => ({ ...prev, studentId: stus[0]._id }));
      }
      setFixtures(fRes.data.data || []);
      setPoomsaeList(pRes.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  // --- Sparring Handlers ---
  const toggleParticipant = (id) => {
    setFixForm((prev) => ({
      ...prev,
      participantIds: prev.participantIds.includes(id)
        ? prev.participantIds.filter((x) => x !== id)
        : [...prev.participantIds, id],
    }));
  };

  const handleCreateFixture = async (e) => {
    e.preventDefault();
    const weightCategory = fixForm.customWeight.trim() || fixForm.weightCategory;
    try {
      await api.post('/practice-progress/fixtures', {
        title: fixForm.title,
        sessionDate: fixForm.sessionDate,
        weightCategory,
        method: fixForm.method,
        participantIds: fixForm.participantIds,
        redStudentId: fixForm.redStudentId,
        blueStudentId: fixForm.blueStudentId,
      });
      toast.success('Sparring fixture generated!');
      setFixForm((prev) => ({ ...prev, participantIds: [], redStudentId: '', blueStudentId: '', customWeight: '' }));
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const updateMatch = async (fixtureId, matchId, payload) => {
    try {
      const res = await api.put(`/practice-progress/fixtures/${fixtureId}/match`, { matchId, ...payload });
      setFixtures((prev) => prev.map((f) => (f._id === fixtureId ? res.data.data : f)));
      if (payload.winnerCorner) toast.success('Winner declared & bracket updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deleteFixture = async (id) => {
    if (!window.confirm('Delete this sparring fixture?')) return;
    try {
      await api.delete(`/practice-progress/fixtures/${id}`);
      toast.success('Fixture deleted.');
      setFixtures((prev) => prev.filter((f) => f._id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // --- Poomsae Handlers ---
  const handleAccuracyOrPres = (field, val) => {
    const num = Math.max(0, Number(val) || 0);
    setPoomsaeForm((prev) => {
      const next = { ...prev, [field]: num };
      const total = Number(Math.min(10, (field === 'accuracyScore' ? num : prev.accuracyScore) + (field === 'presentationScore' ? num : prev.presentationScore)).toFixed(2));
      return { ...next, totalScore: total };
    });
  };

  const handleSavePoomsae = async (e) => {
    e.preventDefault();
    const skillName = poomsaeForm.customPoomsae.trim() || poomsaeForm.skillName;
    try {
      await api.post('/practice-progress', {
        studentId: poomsaeForm.studentId,
        practiceType: 'poomsae',
        category: poomsaeForm.category,
        skillName,
        score: Number(poomsaeForm.totalScore),
        accuracyScore: Number(poomsaeForm.accuracyScore),
        presentationScore: Number(poomsaeForm.presentationScore),
        performanceLevel: poomsaeForm.totalScore >= 8.5 ? 'Proficient' : poomsaeForm.totalScore >= 7 ? 'Advanced' : poomsaeForm.totalScore >= 5 ? 'Intermediate' : 'Developing',
        remarks: poomsaeForm.remarks,
        trainingDate: poomsaeForm.trainingDate,
      });
      toast.success(`Poomsae score saved (${poomsaeForm.totalScore}/10)!`);
      setPoomsaeForm((prev) => ({ ...prev, customPoomsae: '', remarks: '' }));
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deletePoomsae = async (id) => {
    if (!window.confirm('Delete this Poomsae score record?')) return;
    try {
      await api.delete(`/practice-progress/${id}`);
      setPoomsaeList((prev) => prev.filter((p) => p._id !== id));
      toast.success('Deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState message="Loading sparring & poomsae..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Practice Progression"
        description="Choose Sparring (Fighting fixtures & live scoreboard) or Poomsae (scored out of 10)."
      />

      {/* Mode Switcher */}
      <div className="grid gap-3 sm:grid-cols-2 max-w-xl">
        <button
          type="button"
          onClick={() => setMode('sparring')}
          className={`flex items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3.5 font-display text-base font-bold uppercase tracking-wider transition ${
            mode === 'sparring'
              ? 'border-brand-red bg-brand-red text-white shadow-card'
              : 'border-neutral-200 bg-white text-brand-black hover:border-brand-red/50'
          }`}
        >
          <Swords className="h-5 w-5" /> Sparring (Fighting)
        </button>
        <button
          type="button"
          onClick={() => setMode('poomsae')}
          className={`flex items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3.5 font-display text-base font-bold uppercase tracking-wider transition ${
            mode === 'poomsae'
              ? 'border-brand-black bg-brand-black text-brand-gold shadow-card'
              : 'border-neutral-200 bg-white text-brand-black hover:border-brand-black/50'
          }`}
        >
          <Shield className="h-5 w-5" /> Poomsae (Score / 10)
        </button>
      </div>

      {/* ================= SPARRING MODE ================= */}
      {mode === 'sparring' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateFixture} className="card space-y-4 border-t-4 border-t-brand-red">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-brand-black">
              <Shuffle className="h-5 w-5 text-brand-red" /> Create Sparring Fixture / Fight
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="label">Session Title *</label>
                <input required className="input" value={fixForm.title} onChange={(e) => setFixForm({ ...fixForm, title: e.target.value })} />
              </div>
              <div>
                <label className="label">Date</label>
                <input type="date" className="input" value={fixForm.sessionDate} onChange={(e) => setFixForm({ ...fixForm, sessionDate: e.target.value })} />
              </div>
              <div>
                <label className="label">Weight Category</label>
                <select className="input" value={fixForm.weightCategory} onChange={(e) => setFixForm({ ...fixForm, weightCategory: e.target.value })}>
                  {WEIGHT_CATEGORIES.map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Or Custom Weight</label>
                <input className="input" placeholder="e.g., Under 52 kg" value={fixForm.customWeight} onChange={(e) => setFixForm({ ...fixForm, customWeight: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="label">Fixture Making Method</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'manual', label: 'Manual (Red vs Blue)' },
                  { key: 'knockout', label: 'Auto Draw (Knockout Bracket)' },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setFixForm({ ...fixForm, method: m.key })}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                      fixForm.method === m.key
                        ? 'border-brand-black bg-brand-black text-brand-gold'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {fixForm.method === 'manual' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label text-brand-red">Red Corner (Hong) *</label>
                  <select required className="input border-red-300" value={fixForm.redStudentId} onChange={(e) => setFixForm({ ...fixForm, redStudentId: e.target.value })}>
                    <option value="">Select fighter...</option>
                    {students.map((s) => <option key={s._id} value={s._id}>#{s.serialNumber ?? '—'} {s.personalDetails?.fullName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label text-blue-700">Blue Corner (Chung) *</label>
                  <select required className="input border-blue-300" value={fixForm.blueStudentId} onChange={(e) => setFixForm({ ...fixForm, blueStudentId: e.target.value })}>
                    <option value="">Select fighter...</option>
                    {students.map((s) => <option key={s._id} value={s._id}>#{s.serialNumber ?? '—'} {s.personalDetails?.fullName}</option>)}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label mb-0">Select Fighters ({fixForm.participantIds.length} selected)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setFixForm((p) => ({
                        ...p,
                        participantIds: p.participantIds.length === students.length ? [] : students.map((s) => s._id),
                      }))
                    }
                    className="text-xs font-semibold text-brand-red hover:underline"
                  >
                    {fixForm.participantIds.length === students.length ? 'Clear all' : 'Select all'}
                  </button>
                </div>
                {students.length === 0 ? (
                  <p className="text-xs text-neutral-500">Add active students first in the Students tab.</p>
                ) : (
                  <div className="grid max-h-44 gap-2 overflow-y-auto rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 lg:grid-cols-3">
                    {students.map((s) => {
                      const checked = fixForm.participantIds.includes(s._id);
                      return (
                        <label key={s._id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${checked ? 'border-brand-red bg-red-50' : 'border-neutral-200 bg-white'}`}>
                          <input type="checkbox" checked={checked} onChange={() => toggleParticipant(s._id)} className="accent-brand-red" />
                          <span className="font-mono font-bold text-neutral-500">#{s.serialNumber ?? '—'}</span>
                          <span className="truncate">{s.personalDetails?.fullName}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" /> Generate Fixture & Scoreboard
            </button>
          </form>

          {/* Fixture List & Live Scoreboards */}
          {fixtures.length === 0 ? (
            <EmptyState icon={Users} title="No sparring fixtures yet" description="Select fighters, choose weight category & fixture method above to generate matches." />
          ) : (
            <div className="space-y-6">
              {fixtures.map((fix) => (
                <div key={fix._id} className="card space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-bold uppercase text-brand-black">{fix.title}</h3>
                        <StatusBadge status={fix.status} />
                        <span className="badge bg-brand-black text-brand-gold">{fix.weightCategory}</span>
                        <span className="badge bg-brand-surface uppercase text-neutral-600">{fix.method.replace('_', ' ')}</span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">{formatDate(fix.sessionDate)} • {fix.matches?.length || 0} match(es)</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 no-print">
                      <button
                        type="button"
                        onClick={() => setFixtureView('bracket')}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${fixtureView === 'bracket' ? 'border-brand-black bg-brand-black text-white' : 'border-neutral-300 text-neutral-600'}`}
                      >
                        <GitBranch className="h-3.5 w-3.5" /> Draw Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => setFixtureView('cards')}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${fixtureView === 'cards' ? 'border-brand-black bg-brand-black text-white' : 'border-neutral-300 text-neutral-600'}`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" /> Scorecards
                      </button>
                      <button type="button" onClick={() => window.print()} className="btn-secondary px-2.5 py-1.5 text-xs">
                        <Printer className="h-3.5 w-3.5" /> Print
                      </button>
                      <button onClick={() => deleteFixture(fix._id)} className="btn-secondary px-2.5 py-1.5 text-xs text-brand-red">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>

                  {fixtureView === 'bracket' ? (
                    <TournamentBracket
                      fixture={fix}
                      onSelectMatch={(match) => {
                        if (match?.redCorner?.studentId && match?.blueCorner?.studentId && match?.status !== 'bye') {
                          setScoringTarget({ fixtureId: fix._id, matchId: match._id });
                        }
                      }}
                    />
                  ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {(fix.matches || []).map((m) => {
                      const done = m.status === 'completed' || m.status === 'bye';
                      const canScore = Boolean(m.redCorner?.studentId && m.blueCorner?.studentId && m.status !== 'bye');
                      return (
                        <div key={m._id} className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3 shadow-sm">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold uppercase tracking-wider text-neutral-500">{m.roundLabel} • Match #{m.matchNumber}</span>
                            <StatusBadge status={m.status} />
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch">
                            <ScoreStepper
                              color="red"
                              label="Red (Hong)"
                              corner={m.redCorner}
                              disabled={!canScore}
                              onUpdate={(u) => updateMatch(fix._id, m._id, u.score !== undefined ? { redScore: u.score } : { redGamJeom: u.gamJeom })}
                            />
                            <ScoreStepper
                              color="blue"
                              label="Blue (Chung)"
                              corner={m.blueCorner}
                              disabled={!canScore}
                              onUpdate={(u) => updateMatch(fix._id, m._id, u.score !== undefined ? { blueScore: u.score } : { blueGamJeom: u.gamJeom })}
                            />
                          </div>
                          {m.winnerCorner ? (
                            <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-900">
                              <span className="flex items-center gap-1.5">
                                <Trophy className="h-4 w-4 text-brand-gold" />
                                Winner: {m.winnerCorner === 'red' ? m.redCorner?.name : m.winnerCorner === 'blue' ? m.blueCorner?.name : 'Draw'}
                              </span>
                              {m.status === 'completed' && (
                                <button type="button" onClick={() => updateMatch(fix._id, m._id, { status: 'scheduled', winnerCorner: null })} className="text-[11px] font-semibold underline">Reopen</button>
                              )}
                            </div>
                          ) : canScore && (
                            <div className="flex flex-wrap gap-2">
                              <button type="button" onClick={() => updateMatch(fix._id, m._id, { winnerCorner: 'red' })} className="btn-primary flex-1 py-1.5 text-xs">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Red Wins
                              </button>
                              <button type="button" onClick={() => updateMatch(fix._id, m._id, { winnerCorner: 'blue' })} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Blue Wins
                              </button>
                              <button type="button" onClick={() => updateMatch(fix._id, m._id, { winnerCorner: 'draw' })} className="btn-secondary py-1.5 text-xs">Draw</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Match Scoreboard Modal triggered by clicking any box in the Draw Sheet */}
          <Modal
            open={Boolean(scoringTarget)}
            onClose={() => setScoringTarget(null)}
            title="Match Scoreboard"
            size="md"
          >
            {(() => {
              if (!scoringTarget) return null;
              const liveFix = fixtures.find((f) => f._id === scoringTarget.fixtureId);
              const liveMatch = liveFix?.matches?.find((m) => m._id === scoringTarget.matchId);
              if (!liveMatch) return <p className="text-sm text-neutral-500">Match not found.</p>;
              const canScore = Boolean(liveMatch.redCorner?.studentId && liveMatch.blueCorner?.studentId && liveMatch.status !== 'bye');
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-neutral-500">
                      {liveFix.title} &bull; {liveMatch.roundLabel}
                    </span>
                    <StatusBadge status={liveMatch.status} />
                  </div>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <ScoreStepper
                      color="red"
                      label="Red (Hong)"
                      corner={liveMatch.redCorner}
                      disabled={!canScore}
                      onUpdate={(u) => updateMatch(liveFix._id, liveMatch._id, u.score !== undefined ? { redScore: u.score } : { redGamJeom: u.gamJeom })}
                    />
                    <ScoreStepper
                      color="blue"
                      label="Blue (Chung)"
                      corner={liveMatch.blueCorner}
                      disabled={!canScore}
                      onUpdate={(u) => updateMatch(liveFix._id, liveMatch._id, u.score !== undefined ? { blueScore: u.score } : { blueGamJeom: u.gamJeom })}
                    />
                  </div>
                  {liveMatch.winnerCorner ? (
                    <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                      <span className="flex items-center gap-1.5">
                        <Trophy className="h-4 w-4 text-brand-gold" />
                        Winner: {liveMatch.winnerCorner === 'red' ? liveMatch.redCorner?.name : liveMatch.winnerCorner === 'blue' ? liveMatch.blueCorner?.name : 'Draw'}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateMatch(liveFix._id, liveMatch._id, { status: 'scheduled', winnerCorner: null })}
                        className="underline"
                      >
                        Reopen
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateMatch(liveFix._id, liveMatch._id, { winnerCorner: 'red' });
                          setScoringTarget(null);
                        }}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Red Wins & Advance
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateMatch(liveFix._id, liveMatch._id, { winnerCorner: 'blue' });
                          setScoringTarget(null);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Blue Wins & Advance
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </Modal>
        </div>
      )}

      {/* ================= POOMSAE MODE ================= */}
      {mode === 'poomsae' && (
        <div className="space-y-6">
          <form onSubmit={handleSavePoomsae} className="card space-y-4 border-t-4 border-t-brand-gold">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold uppercase text-brand-black">
              <Shield className="h-5 w-5 text-brand-gold" /> Poomsae Score Marking (Out of 10)
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="label">Student *</label>
                <select required className="input" value={poomsaeForm.studentId} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, studentId: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map((s) => <option key={s._id} value={s._id}>#{s.serialNumber ?? '—'} {s.personalDetails?.fullName}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Poomsae Name</label>
                <select className="input" value={poomsaeForm.skillName} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, skillName: e.target.value })}>
                  {POOMSAE_NAMES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Or Custom Poomsae</label>
                <input className="input" placeholder="Optional custom name" value={poomsaeForm.customPoomsae} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, customPoomsae: e.target.value })} />
              </div>
              <div>
                <label className="label">Category</label>
                <select className="input" value={poomsaeForm.category} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, category: e.target.value })}>
                  {POOMSAE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-4 rounded-xl bg-brand-surface p-4 sm:grid-cols-3">
              <div>
                <label className="label">Accuracy (0 – 4.0)</label>
                <input type="number" step="0.1" min="0" max="4" className="input font-mono font-bold" value={poomsaeForm.accuracyScore} onChange={(e) => handleAccuracyOrPres('accuracyScore', e.target.value)} />
              </div>
              <div>
                <label className="label">Presentation (0 – 6.0)</label>
                <input type="number" step="0.1" min="0" max="6" className="input font-mono font-bold" value={poomsaeForm.presentationScore} onChange={(e) => handleAccuracyOrPres('presentationScore', e.target.value)} />
              </div>
              <div>
                <label className="label text-brand-red">Total Score (Out of 10)</label>
                <input type="number" step="0.1" min="0" max="10" className="input border-brand-red bg-white font-display text-xl font-bold text-brand-red" value={poomsaeForm.totalScore} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, totalScore: Math.min(10, Math.max(0, Number(e.target.value) || 0)) })} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Date</label>
                <input type="date" className="input" value={poomsaeForm.trainingDate} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, trainingDate: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Remarks / Coach Feedback</label>
                <input className="input" placeholder="e.g., Sharp stance, improve eye gaze" value={poomsaeForm.remarks} onChange={(e) => setPoomsaeForm({ ...poomsaeForm, remarks: e.target.value })} />
              </div>
            </div>

            <button type="submit" className="btn-primary">
              <Plus className="h-4 w-4" /> Save Poomsae Score ({poomsaeForm.totalScore} / 10)
            </button>
          </form>

          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th">Date</th>
                  <th className="table-th">Student</th>
                  <th className="table-th">Poomsae Name</th>
                  <th className="table-th">Category</th>
                  <th className="table-th">Acc / Pres</th>
                  <th className="table-th">Score / 10</th>
                  <th className="table-th">Remarks</th>
                  <th className="table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {poomsaeList.length === 0 ? (
                  <tr><td colSpan={8} className="table-td text-center text-neutral-400">No Poomsae scores recorded yet.</td></tr>
                ) : poomsaeList.map((r) => (
                  <tr key={r._id}>
                    <td className="table-td text-xs">{formatDate(r.trainingDate)}</td>
                    <td className="table-td font-semibold">
                      {r.studentId?.serialNumber && <span className="mr-1.5 font-mono text-xs text-neutral-400">#{r.studentId.serialNumber}</span>}
                      {r.studentId?.personalDetails?.fullName || 'Student'}
                    </td>
                    <td className="table-td">{r.skillName}</td>
                    <td className="table-td"><span className="badge bg-brand-surface">{r.category}</span></td>
                    <td className="table-td font-mono text-xs text-neutral-600">
                      {r.accuracyScore ?? '—'} / {r.presentationScore ?? '—'}
                    </td>
                    <td className="table-td">
                      <span className="inline-flex rounded-lg bg-brand-black px-2.5 py-1 font-display text-sm font-bold text-brand-gold">
                        {Number(r.score).toFixed(1)} / 10
                      </span>
                    </td>
                    <td className="table-td text-xs text-neutral-600">{r.remarks || '—'}</td>
                    <td className="table-td text-right">
                      <button onClick={() => deletePoomsae(r._id)} className="btn-secondary px-2 py-1 text-brand-red">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
