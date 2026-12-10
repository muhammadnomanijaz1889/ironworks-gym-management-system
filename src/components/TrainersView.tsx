import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { GymDatabase, Trainer } from '../types/gym';
import { formatPKR, getInitials, getMembershipStatus } from '../utils/dateUtils';
import { StatusText } from './StatusText';
import { Modal } from './Modal';

interface TrainersViewProps {
  db: GymDatabase;
  onAddTrainer: (input: Omit<Trainer, 'id' | 'code'>) => void;
  onUpdateTrainer: (id: string, updates: Partial<Trainer>) => void;
  onDeleteTrainer: (id: string) => void;
}

export function TrainersView({
  db,
  onAddTrainer,
  onUpdateTrainer,
  onDeleteTrainer,
}: TrainersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'On Leave'>('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [rosterTrainer, setRosterTrainer] = useState<Trainer | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shift, setShift] = useState('Morning (06:00 – 14:00)');
  const [monthlySalaryPkr, setMonthlySalaryPkr] = useState('75000');
  const [experienceYears, setExperienceYears] = useState('4');
  const [status, setStatus] = useState<'Active' | 'On Leave'>('Active');

  const assignedCountByTrainer = useMemo(() => {
    const map = new Map<string, number>();
    db.members.forEach((m) => {
      if (m.trainerId) {
        map.set(m.trainerId, (map.get(m.trainerId) || 0) + 1);
      }
    });
    return map;
  }, [db.members]);

  const workoutCountByTrainer = useMemo(() => {
    const map = new Map<string, number>();
    db.workoutPlans.forEach((w) => {
      map.set(w.trainerId, (map.get(w.trainerId) || 0) + 1);
    });
    return map;
  }, [db.workoutPlans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.trainers.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q)
      );
    });
  }, [db.trainers, search, statusFilter]);

  const openAdd = () => {
    setEditingTrainer(null);
    setFullName('');
    setSpecialty('Strength & Conditioning');
    setPhone('');
    setEmail('');
    setShift('Morning (06:00 – 14:00)');
    setMonthlySalaryPkr('75000');
    setExperienceYears('4');
    setStatus('Active');
    setIsFormOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditingTrainer(t);
    setFullName(t.fullName);
    setSpecialty(t.specialty);
    setPhone(t.phone);
    setEmail(t.email);
    setShift(t.shift);
    setMonthlySalaryPkr(String(t.monthlySalaryPkr));
    setExperienceYears(String(t.experienceYears));
    setStatus(t.status);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !specialty.trim()) return;
    const payload = {
      fullName: fullName.trim(),
      specialty: specialty.trim(),
      phone: phone.trim(),
      email: email.trim(),
      shift: shift.trim(),
      monthlySalaryPkr: Math.max(0, Number(monthlySalaryPkr) || 0),
      experienceYears: Math.max(0, Number(experienceYears) || 0),
      status,
      avatarUrl: editingTrainer?.avatarUrl,
    };

    if (editingTrainer) {
      onUpdateTrainer(editingTrainer.id, payload);
    } else {
      onAddTrainer(payload);
    }
    setIsFormOpen(false);
  };

  const rosterMembers = useMemo(() => {
    if (!rosterTrainer) return [];
    return db.members.filter((m) => m.trainerId === rosterTrainer.id);
  }, [db.members, rosterTrainer]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter trainers by availability"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
        >
          {(['All', 'Active', 'On Leave'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trainer or specialty..."
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Trainer</span>
          </button>
        </div>
      </div>

      {/* Trainer Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No trainers match your current filter
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Trainer</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((trainer) => {
            const memberCount = assignedCountByTrainer.get(trainer.id) || 0;
            const workoutCount = workoutCountByTrainer.get(trainer.id) || 0;
            return (
              <article
                key={trainer.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {trainer.avatarUrl ? (
                      <img
                        src={trainer.avatarUrl}
                        alt={trainer.fullName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-slate-900 text-white font-display font-semibold text-base flex items-center justify-center shrink-0">
                        {getInitials(trainer.fullName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                        <span>{trainer.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trainer.experienceYears} yrs exp</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 truncate mt-0.5">
                        {trainer.fullName}
                      </h3>
                      <p className="text-xs text-slate-600 truncate">
                        {trainer.specialty}
                      </p>
                    </div>
                  </div>
                  <StatusText status={trainer.status} />
                </div>

                <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Shift</div>
                    <div className="font-medium text-slate-900 mt-0.5 truncate">
                      {trainer.shift.split(' ')[0]}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Assigned</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                      {memberCount} members · {workoutCount} plans
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500">Monthly Pay</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">
                      {formatPKR(trainer.monthlySalaryPkr)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="text-slate-500 font-mono tabular-nums truncate">
                    {trainer.phone} · {trainer.email}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRosterTrainer(trainer)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Roster</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(trainer)}
                      aria-label={`Edit ${trainer.fullName}`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(trainer.id)}
                      aria-label={`Delete ${trainer.fullName}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Trainer Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={
          editingTrainer
            ? `Edit Trainer · ${editingTrainer.code}`
            : 'Add New Trainer'
        }
        subtitle="Maintain trainer credentials, shift schedule, and compensation"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Tariq Mehmood"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Specialty *
              </label>
              <input
                type="text"
                required
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Strength & Conditioning"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-0000000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coach@ironworksgym.pk"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Shift
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Morning (06:00 – 14:00)">
                  Morning (06:00 – 14:00)
                </option>
                <option value="Morning (07:00 – 15:00)">
                  Morning (07:00 – 15:00)
                </option>
                <option value="Evening (14:00 – 22:00)">
                  Evening (14:00 – 22:00)
                </option>
                <option value="Evening (15:00 – 23:00)">
                  Evening (15:00 – 23:00)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as 'Active' | 'On Leave')
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Monthly Salary (PKR)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={monthlySalaryPkr}
                onChange={(e) => setMonthlySalaryPkr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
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
              {editingTrainer ? 'Save Changes' : 'Add Trainer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assigned Roster Modal */}
      <Modal
        isOpen={Boolean(rosterTrainer)}
        onClose={() => setRosterTrainer(null)}
        title={rosterTrainer ? `${rosterTrainer.fullName} · Assigned Roster` : ''}
        subtitle={rosterTrainer?.specialty}
      >
        {rosterTrainer && (
          <div className="space-y-4">
            {rosterMembers.length === 0 ? (
              <p className="text-sm text-slate-500">
                No members are currently assigned to this trainer.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">Member</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rosterMembers.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {m.memberCode}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {m.fullName}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusText status={getMembershipStatus(m.endDate)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Trainer Modal */}
      <Modal
        isOpen={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Remove Trainer"
        subtitle="Assigned members will become unassigned."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to remove this trainer from the staff directory?
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDeleteId) onDeleteTrainer(confirmDeleteId);
                setConfirmDeleteId(null);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Remove Trainer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
