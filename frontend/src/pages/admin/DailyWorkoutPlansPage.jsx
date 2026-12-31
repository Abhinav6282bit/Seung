import React, { useEffect, useState } from 'react';
import { Dumbbell, Plus, Trash2, Edit2, Clock, CheckCircle2, Circle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, todayIsoDate } from '../../utils/formatters';
import { EmptyState, LoadingState, Modal, PageHeader } from '../../components/common/CommonUI';

const FOCUS_AREAS = ['General', 'Warm-up', 'Kicks', 'Poomsae', 'Sparring', 'Conditioning', 'Flexibility', 'Self-Defence'];

const emptyForm = () => ({
  planDate: todayIsoDate(),
  title: '',
  focusArea: 'General',
  durationMinutes: 60,
  description: '',
  exercises: [{ name: '', setsOrDuration: '', notes: '' }],
});

export function DailyWorkoutPlansPage() {
  const toast = useToast();
  const [scope, setScope] = useState('today');
  const [selectedDate, setSelectedDate] = useState(todayIsoDate());
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const params = scope === 'date' ? { date: selectedDate } : (scope === 'all' ? {} : { scope });
      const res = await api.get('/workout-plans', { params });
      setPlans(res.data?.data || []);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPlans(); }, [scope, selectedDate]);

  const openCreate = () => {
    setEditingPlan(null);
    setForm({ ...emptyForm(), planDate: scope === 'date' ? selectedDate : todayIsoDate() });
    setModalOpen(true);
  };

  const openEdit = (plan) => {
    setEditingPlan(plan);
    setForm({
      planDate: plan.planDate ? new Date(plan.planDate).toISOString().slice(0, 10) : todayIsoDate(),
      title: plan.title || '',
      focusArea: plan.focusArea || 'General',
      durationMinutes: plan.durationMinutes || 60,
      description: plan.description || '',
      exercises: (plan.exercises && plan.exercises.length)
        ? plan.exercises.map((e) => ({ name: e.name || '', setsOrDuration: e.setsOrDuration || '', notes: e.notes || '' }))
        : [{ name: '', setsOrDuration: '', notes: '' }],
    });
    setModalOpen(true);
  };

  const addExerciseRow = () => {
    setForm((f) => ({ ...f, exercises: [...f.exercises, { name: '', setsOrDuration: '', notes: '' }] }));
  };

  const updateExerciseRow = (index, field, value) => {
    setForm((f) => ({
      ...f,
      exercises: f.exercises.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex)),
    }));
  };

  const removeExerciseRow = (index) => {
    setForm((f) => ({
      ...f,
      exercises: f.exercises.length > 1 ? f.exercises.filter((_, i) => i !== index) : [{ name: '', setsOrDuration: '', notes: '' }],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        durationMinutes: Number(form.durationMinutes) || 60,
        exercises: form.exercises.filter((ex) => ex.name.trim()),
      };
      if (editingPlan) {
        await api.put(`/workout-plans/${editingPlan._id}`, payload);
        toast.success('Workout plan updated.');
      } else {
        await api.post('/workout-plans', payload);
        toast.success('Daily workout plan added.');
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (plan) => {
    const nextStatus = plan.status === 'completed' ? 'active' : 'completed';
    try {
      await api.put(`/workout-plans/${plan._id}`, { status: nextStatus });
      toast.success(`Marked as ${nextStatus}.`);
      loadPlans();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`Delete workout plan "${plan.title}"?`)) return;
    try {
      await api.delete(`/workout-plans/${plan._id}`);
      toast.success('Workout plan deleted.');
      loadPlans();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Workout Plan"
        description="Create and manage daily Taekwondo training sessions. Today's plans appear on both the Admin and Coach / Instructor dashboards."
        actions={
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Workout Plan
          </button>
        }
      />

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'today', label: 'Today' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'all', label: 'All Plans' },
            { id: 'date', label: 'Pick Date' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScope(opt.id)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                scope === opt.id
                  ? 'border-brand-red bg-brand-red text-white'
                  : 'border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {scope === 'date' && (
          <input
            type="date"
            className="input w-48"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        )}
      </div>

      {loading ? (
        <LoadingState />
      ) : plans.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title={scope === 'today' ? 'No workout plan added for today' : 'No workout plans found'}
          description="Click 'Add Workout Plan' to post drills, sets, and focus areas."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan._id} className="card flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge bg-brand-black text-brand-gold dark:bg-brand-gold/20 dark:text-brand-gold">
                      {plan.focusArea}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                      <Clock className="h-3.5 w-3.5" /> {plan.durationMinutes} min
                    </span>
                    <span className="text-xs font-semibold text-neutral-500">
                      {formatDate(plan.planDate)}
                    </span>
                  </div>
                  <h3 className={`mt-2 font-display text-xl font-bold uppercase ${plan.status === 'completed' ? 'line-through opacity-60' : ''}`}>
                    {plan.title}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleStatus(plan)}
                    title={plan.status === 'completed' ? 'Mark active' : 'Mark completed'}
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-emerald-600 dark:hover:bg-neutral-800"
                  >
                    {plan.status === 'completed' ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(plan)}
                    title="Edit plan"
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-brand-black dark:hover:bg-neutral-800"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(plan)}
                    title="Delete plan"
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-red-50 hover:text-brand-red dark:hover:bg-red-900/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {plan.description && (
                <p className="text-sm text-neutral-600 dark:text-neutral-300">{plan.description}</p>
              )}

              {plan.exercises?.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-neutral-200 bg-brand-surface/50 p-3 dark:border-neutral-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Drills & Exercises</p>
                  {plan.exercises.map((ex, i) => (
                    <div key={i} className="flex items-start justify-between gap-3 border-t border-neutral-200/70 pt-1.5 first:border-t-0 first:pt-0 dark:border-neutral-800">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-brand-black">{ex.name}</p>
                        {ex.notes && <p className="text-xs text-neutral-500">{ex.notes}</p>}
                      </div>
                      {ex.setsOrDuration && (
                        <span className="shrink-0 rounded bg-brand-red/10 px-2 py-0.5 text-xs font-bold text-brand-red">
                          {ex.setsOrDuration}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-auto flex items-center justify-between border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-500 dark:border-neutral-800">
                <span>Added by: <strong>{plan.createdBy?.name || 'Coach'}</strong></span>
                <span className={`badge ${plan.status === 'completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'}`}>
                  {plan.status === 'completed' ? 'Completed' : 'Active'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingPlan ? 'Edit Workout Plan' : 'Add Daily Workout Plan'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label">Workout Title</label>
              <input
                required
                className="input"
                placeholder="e.g., Speed Kicking & Cardio Drills"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Date</label>
              <input
                required
                type="date"
                className="input"
                value={form.planDate}
                onChange={(e) => setForm({ ...form, planDate: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Focus Area</label>
              <select
                className="input"
                value={form.focusArea}
                onChange={(e) => setForm({ ...form, focusArea: e.target.value })}
              >
                {FOCUS_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Duration (Minutes)</label>
              <input
                type="number"
                min="5"
                max="300"
                className="input"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0">Drills / Exercises</label>
              <button type="button" onClick={addExerciseRow} className="text-xs font-semibold text-brand-red hover:underline">
                + Add Drill
              </button>
            </div>
            <div className="space-y-2">
              {form.exercises.map((ex, idx) => (
                <div key={idx} className="grid gap-2 rounded-lg border border-neutral-200 p-2.5 sm:grid-cols-12 dark:border-neutral-800">
                  <input
                    className="input sm:col-span-5"
                    placeholder="Drill / exercise name"
                    value={ex.name}
                    onChange={(e) => updateExerciseRow(idx, 'name', e.target.value)}
                  />
                  <input
                    className="input sm:col-span-3"
                    placeholder="e.g., 3x20 / 5 min"
                    value={ex.setsOrDuration}
                    onChange={(e) => updateExerciseRow(idx, 'setsOrDuration', e.target.value)}
                  />
                  <input
                    className="input sm:col-span-3"
                    placeholder="Notes (optional)"
                    value={ex.notes}
                    onChange={(e) => updateExerciseRow(idx, 'notes', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => removeExerciseRow(idx)}
                    className="flex items-center justify-center rounded-lg border border-neutral-200 p-2 text-neutral-500 hover:bg-red-50 hover:text-brand-red sm:col-span-1 dark:border-neutral-700"
                    title="Remove row"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Coach Notes / Instructions</label>
            <textarea
              rows={2}
              className="input"
              placeholder="Warm-up notes, equipment needed, intensity..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : (editingPlan ? 'Save Changes' : 'Add Workout Plan')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
