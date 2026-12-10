import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import {
  GymDatabase,
  WorkoutDay,
  WorkoutDifficulty,
  WorkoutGoal,
  WorkoutPlan,
} from '../types/gym';
import { Modal } from './Modal';

interface WorkoutsViewProps {
  db: GymDatabase;
  onAddWorkoutPlan: (input: Omit<WorkoutPlan, 'id' | 'code'>) => void;
  onUpdateWorkoutPlan: (id: string, updates: Partial<WorkoutPlan>) => void;
  onDeleteWorkoutPlan: (id: string) => void;
}

export function WorkoutsView({
  db,
  onAddWorkoutPlan,
  onUpdateWorkoutPlan,
  onDeleteWorkoutPlan,
}: WorkoutsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    db.workoutPlans[0]?.id || ''
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);

  // Builder form state
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState<WorkoutGoal>('Hypertrophy');
  const [difficulty, setDifficulty] =
    useState<WorkoutDifficulty>('Intermediate');
  const [trainerId, setTrainerId] = useState(db.trainers[0]?.id || '');
  const [durationWeeks, setDurationWeeks] = useState('8');
  const [days, setDays] = useState<WorkoutDay[]>([]);

  const trainerById = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );

  const membersByWorkout = useMemo(() => {
    const map = new Map<string, string[]>();
    db.members.forEach((m) => {
      if (m.workoutPlanId) {
        const list = map.get(m.workoutPlanId) || [];
        list.push(m.fullName);
        map.set(m.workoutPlanId, list);
      }
    });
    return map;
  }, [db.members]);

  const activePlan =
    db.workoutPlans.find((w) => w.id === selectedId) || db.workoutPlans[0];

  const openAdd = () => {
    setEditingPlan(null);
    setTitle('');
    setGoal('Hypertrophy');
    setDifficulty('Intermediate');
    setTrainerId(db.trainers[0]?.id || '');
    setDurationWeeks('8');
    setDays([
      {
        id: `day-${Date.now()}`,
        dayLabel: 'Day 1 · Monday',
        focus: 'Upper Body Compound',
        exercises: [
          {
            id: `ex-${Date.now()}`,
            name: 'Barbell Bench Press',
            sets: 4,
            reps: '8–10',
            restSeconds: 90,
          },
        ],
      },
    ]);
    setIsFormOpen(true);
  };

  const openEdit = (plan: WorkoutPlan) => {
    setEditingPlan(plan);
    setTitle(plan.title);
    setGoal(plan.goal);
    setDifficulty(plan.difficulty);
    setTrainerId(plan.trainerId);
    setDurationWeeks(String(plan.durationWeeks));
    setDays(
      plan.days.map((d) => ({
        ...d,
        exercises: d.exercises.map((ex) => ({ ...ex })),
      }))
    );
    setIsFormOpen(true);
  };

  const addDay = () => {
    setDays((prev) => [
      ...prev,
      {
        id: `day-${Date.now()}-${prev.length}`,
        dayLabel: `Day ${prev.length + 1}`,
        focus: 'Training Focus',
        exercises: [
          {
            id: `ex-${Date.now()}`,
            name: 'New Exercise',
            sets: 3,
            reps: '10–12',
            restSeconds: 60,
          },
        ],
      },
    ]);
  };

  const removeDay = (dayId: string) => {
    setDays((prev) => prev.filter((d) => d.id !== dayId));
  };

  const updateDayField = (
    dayId: string,
    field: 'dayLabel' | 'focus',
    value: string
  ) => {
    setDays((prev) =>
      prev.map((d) => (d.id === dayId ? { ...d, [field]: value } : d))
    );
  };

  const addExercise = (dayId: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  name: '',
                  sets: 3,
                  reps: '10–12',
                  restSeconds: 60,
                },
              ],
            }
          : d
      )
    );
  };

  const removeExercise = (dayId: string, exId: string) => {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId
          ? { ...d, exercises: d.exercises.filter((e) => e.id !== exId) }
          : d
      )
    );
  };

  const updateExercise = (
    dayId: string,
    exId: string,
    field: 'name' | 'sets' | 'reps' | 'restSeconds',
    value: string | number
  ) => {
    setDays((prev) =>
      prev.map((d) =>
        d.id === dayId
          ? {
              ...d,
              exercises: d.exercises.map((ex) =>
                ex.id === exId ? { ...ex, [field]: value } : ex
              ),
            }
          : d
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cleanedDays = days.map((d) => ({
      ...d,
      exercises: d.exercises.filter((ex) => ex.name.trim().length > 0),
    }));

    const payload = {
      title: title.trim(),
      goal,
      difficulty,
      trainerId,
      durationWeeks: Math.max(1, Number(durationWeeks) || 4),
      days: cleanedDays,
    };

    if (editingPlan) {
      onUpdateWorkoutPlan(editingPlan.id, payload);
    } else {
      onAddWorkoutPlan(payload);
    }
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Workout Programs & Splits
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Design structured training programs, assign coaches, and track enrolled members
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create Workout Plan</span>
        </button>
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Program List (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {db.workoutPlans.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No workout plans created yet.
            </div>
          ) : (
            db.workoutPlans.map((wp) => {
              const isSelected = activePlan?.id === wp.id;
              const enrolledCount = (membersByWorkout.get(wp.id) || []).length;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => setSelectedId(wp.id)}
                  className={`w-full text-left px-4 py-4 transition-colors block ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'hover:bg-slate-50 text-slate-900'
                  }`}
                >
                  <div
                    className={`text-[11px] font-mono tabular-nums ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {wp.code} · {wp.goal} · {wp.difficulty}
                  </div>
                  <div className="font-display font-semibold text-sm mt-1">
                    {wp.title}
                  </div>
                  <div
                    className={`text-xs mt-1.5 flex items-center justify-between ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span>
                      {trainerById.get(wp.trainerId)?.fullName || 'Coach'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {wp.days.length}d · {enrolledCount} members
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Program Schedule (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          {!activePlan ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Select a workout plan to inspect its weekly schedule.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    {activePlan.code} · {activePlan.goal} ·{' '}
                    {activePlan.difficulty} · {activePlan.durationWeeks} weeks
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                    {activePlan.title}
                  </h3>
                  <div className="text-xs text-slate-600 mt-1.5 flex flex-wrap items-center gap-3">
                    <span>
                      Designed by{' '}
                      <strong className="font-medium text-slate-900">
                        {trainerById.get(activePlan.trainerId)?.fullName ||
                          'Staff Coach'}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      {(membersByWorkout.get(activePlan.id) || []).length > 0
                        ? (membersByWorkout.get(activePlan.id) || []).join(', ')
                        : 'No members currently assigned'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(activePlan)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit Program</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteWorkoutPlan(activePlan.id);
                      setSelectedId('');
                    }}
                    aria-label={`Delete ${activePlan.title}`}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Training Days */}
              <div className="space-y-6">
                {activePlan.days.map((day) => (
                  <div key={day.id} className="space-y-2.5">
                    <div className="flex items-baseline justify-between">
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        {day.dayLabel}
                      </h4>
                      <span className="text-xs text-slate-500">{day.focus}</span>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 px-4">Exercise</th>
                            <th className="py-2.5 px-3 text-right">Sets</th>
                            <th className="py-2.5 px-3 text-right">Reps</th>
                            <th className="py-2.5 px-4 text-right">Rest</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {day.exercises.map((ex) => (
                            <tr key={ex.id}>
                              <td className="py-2.5 px-4 font-medium text-slate-900">
                                {ex.name}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {ex.sets}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {ex.reps}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                                {ex.restSeconds > 0 ? `${ex.restSeconds}s` : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Workout Plan Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={
          editingPlan
            ? `Edit Workout Plan · ${editingPlan.code}`
            : 'Create Workout Plan'
        }
        subtitle="Build weekly training splits and exercise prescriptions"
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Program Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Upper / Lower Strength Split"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Goal
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as WorkoutGoal)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Hypertrophy">Hypertrophy</option>
                <option value="Fat Loss">Fat Loss</option>
                <option value="Strength & Power">Strength & Power</option>
                <option value="General Fitness">General Fitness</option>
                <option value="Mobility">Mobility</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as WorkoutDifficulty)
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lead Trainer
              </label>
              <select
                value={trainerId}
                onChange={(e) => setTrainerId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.trainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Weeks)
              </label>
              <input
                type="number"
                min={1}
                max={52}
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-900">
                Training Days ({days.length})
              </h4>
              <button
                type="button"
                onClick={addDay}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Day</span>
              </button>
            </div>

            {days.map((day) => (
              <div
                key={day.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={day.dayLabel}
                    onChange={(e) =>
                      updateDayField(day.id, 'dayLabel', e.target.value)
                    }
                    placeholder="Day 1 · Monday"
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md flex-1 min-w-[140px]"
                  />
                  <input
                    type="text"
                    value={day.focus}
                    onChange={(e) =>
                      updateDayField(day.id, 'focus', e.target.value)
                    }
                    placeholder="Muscle group focus"
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md flex-1 min-w-[160px]"
                  />
                  {days.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDay(day.id)}
                      className="text-xs text-red-600 hover:underline px-2"
                    >
                      Remove Day
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {day.exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="grid grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={ex.name}
                        onChange={(e) =>
                          updateExercise(day.id, ex.id, 'name', e.target.value)
                        }
                        placeholder="Exercise name"
                        className="col-span-5 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                      />
                      <input
                        type="number"
                        min={1}
                        value={ex.sets}
                        onChange={(e) =>
                          updateExercise(
                            day.id,
                            ex.id,
                            'sets',
                            Number(e.target.value) || 1
                          )
                        }
                        title="Sets"
                        placeholder="Sets"
                        className="col-span-2 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                      />
                      <input
                        type="text"
                        value={ex.reps}
                        onChange={(e) =>
                          updateExercise(day.id, ex.id, 'reps', e.target.value)
                        }
                        title="Reps"
                        placeholder="Reps"
                        className="col-span-2 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                      />
                      <input
                        type="number"
                        min={0}
                        step={15}
                        value={ex.restSeconds}
                        onChange={(e) =>
                          updateExercise(
                            day.id,
                            ex.id,
                            'restSeconds',
                            Number(e.target.value) || 0
                          )
                        }
                        title="Rest (sec)"
                        placeholder="Rest s"
                        className="col-span-2 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => removeExercise(day.id, ex.id)}
                        aria-label="Remove exercise"
                        className="col-span-1 p-1 text-slate-400 hover:text-red-600 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addExercise(day.id)}
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    + Add Exercise
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              {editingPlan ? 'Save Workout Plan' : 'Create Workout Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
