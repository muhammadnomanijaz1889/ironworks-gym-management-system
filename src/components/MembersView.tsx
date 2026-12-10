import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  GymDatabase,
  Member,
  MembershipStatus,
  PaymentMethod,
} from '../types/gym';
import {
  addDaysISO,
  daysRemaining,
  downloadCSV,
  formatDateShort,
  formatPKR,
  getMembershipStatus,
  getTodayISO,
} from '../utils/dateUtils';
import { StatusText } from './StatusText';
import { Modal } from './Modal';

interface MembersViewProps {
  db: GymDatabase;
  onAddMember: (
    input: Omit<Member, 'id' | 'memberCode'> & {
      recordInitialPayment?: boolean;
      paymentMethod?: PaymentMethod;
    }
  ) => void;
  onUpdateMember: (id: string, updates: Partial<Member>) => void;
  onDeleteMember: (id: string) => void;
  onQuickRenew: (member: Member) => void;
  onQuickCheckIn: (memberId: string) => void;
}

type StatusFilter = 'All' | MembershipStatus;

export function MembersView({
  db,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onQuickRenew,
  onQuickCheckIn,
}: MembersViewProps) {
  const today = getTodayISO();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [planFilter, setPlanFilter] = useState<string>('All');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [viewingMember, setViewingMember] = useState<Member | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const defaultPlan = db.plans.find((p) => p.isActive) || db.plans[0];
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [age, setAge] = useState('24');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [planId, setPlanId] = useState(defaultPlan?.id || '');
  const [trainerId, setTrainerId] = useState(db.trainers[0]?.id || '');
  const [workoutPlanId, setWorkoutPlanId] = useState(
    db.workoutPlans[0]?.id || ''
  );
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(
    defaultPlan ? addDaysISO(today, defaultPlan.durationDays) : today
  );
  const [notes, setNotes] = useState('');
  const [recordInitialPayment, setRecordInitialPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [formError, setFormError] = useState('');

  const planById = useMemo(
    () => new Map(db.plans.map((p) => [p.id, p])),
    [db.plans]
  );
  const trainerById = useMemo(
    () => new Map(db.trainers.map((t) => [t.id, t])),
    [db.trainers]
  );
  const workoutById = useMemo(
    () => new Map(db.workoutPlans.map((w) => [w.id, w])),
    [db.workoutPlans]
  );

  const enrichedMembers = useMemo(() => {
    return db.members.map((m) => ({
      member: m,
      status: getMembershipStatus(m.endDate, today),
      daysLeft: daysRemaining(m.endDate, today),
    }));
  }, [db.members, today]);

  const counts = useMemo(() => {
    return {
      All: enrichedMembers.length,
      Active: enrichedMembers.filter((e) => e.status === 'Active').length,
      'Expiring Soon': enrichedMembers.filter(
        (e) => e.status === 'Expiring Soon'
      ).length,
      Expired: enrichedMembers.filter((e) => e.status === 'Expired').length,
    };
  }, [enrichedMembers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedMembers.filter(({ member, status }) => {
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (planFilter !== 'All' && member.planId !== planFilter) return false;
      if (!q) return true;
      return (
        member.fullName.toLowerCase().includes(q) ||
        member.memberCode.toLowerCase().includes(q) ||
        member.phone.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q)
      );
    });
  }, [enrichedMembers, search, statusFilter, planFilter]);

  const openAddModal = () => {
    const plan = db.plans.find((p) => p.isActive) || db.plans[0];
    setEditingMember(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setGender('Male');
    setAge('24');
    setEmergencyContact('');
    setPlanId(plan?.id || '');
    setTrainerId(db.trainers[0]?.id || '');
    setWorkoutPlanId(db.workoutPlans[0]?.id || '');
    setStartDate(today);
    setEndDate(plan ? addDaysISO(today, plan.durationDays) : today);
    setNotes('');
    setRecordInitialPayment(true);
    setPaymentMethod('Cash');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditModal = (m: Member) => {
    setEditingMember(m);
    setFullName(m.fullName);
    setPhone(m.phone);
    setEmail(m.email);
    setGender(m.gender);
    setAge(String(m.age));
    setEmergencyContact(m.emergencyContact);
    setPlanId(m.planId);
    setTrainerId(m.trainerId || '');
    setWorkoutPlanId(m.workoutPlanId || '');
    setStartDate(m.startDate);
    setEndDate(m.endDate);
    setNotes(m.notes);
    setRecordInitialPayment(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const handlePlanOrStartChange = (nextPlanId: string, nextStart: string) => {
    setPlanId(nextPlanId);
    setStartDate(nextStart);
    const plan = planById.get(nextPlanId);
    if (plan && nextStart) {
      setEndDate(addDaysISO(nextStart, plan.durationDays));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setFormError('Full name and phone number are required.');
      return;
    }
    const parsedAge = Number(age);
    if (Number.isNaN(parsedAge) || parsedAge < 12 || parsedAge > 95) {
      setFormError('Please enter a valid age between 12 and 95.');
      return;
    }
    if (!planId) {
      setFormError('Please select a membership plan.');
      return;
    }

    if (editingMember) {
      onUpdateMember(editingMember.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        gender,
        age: parsedAge,
        emergencyContact: emergencyContact.trim(),
        planId,
        trainerId: trainerId || null,
        workoutPlanId: workoutPlanId || null,
        startDate,
        endDate,
        notes: notes.trim(),
      });
    } else {
      onAddMember({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        gender,
        age: parsedAge,
        emergencyContact: emergencyContact.trim(),
        planId,
        trainerId: trainerId || null,
        workoutPlanId: workoutPlanId || null,
        joinDate: today,
        startDate,
        endDate,
        notes: notes.trim(),
        recordInitialPayment,
        paymentMethod,
      });
    }
    setIsFormOpen(false);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `gym-members-${today}.csv`,
      [
        'Member ID',
        'Full Name',
        'Phone',
        'Email',
        'Gender',
        'Age',
        'Plan',
        'Trainer',
        'Start Date',
        'Expiry Date',
        'Status',
      ],
      filtered.map(({ member, status }) => [
        member.memberCode,
        member.fullName,
        member.phone,
        member.email,
        member.gender,
        member.age,
        planById.get(member.planId)?.name || '',
        member.trainerId ? trainerById.get(member.trainerId)?.fullName || '' : 'Unassigned',
        member.startDate,
        member.endDate,
        status,
      ])
    );
  };

  const memberPayments = useMemo(() => {
    if (!viewingMember) return [];
    return db.payments
      .filter((p) => p.memberId === viewingMember.id)
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [db.payments, viewingMember]);

  const memberAttendance = useMemo(() => {
    if (!viewingMember) return [];
    return db.attendance
      .filter((a) => a.memberId === viewingMember.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [db.attendance, viewingMember]);

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Status Filter */}
          <div
            role="tablist"
            aria-label="Filter members by membership status"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(['All', 'Active', 'Expiring Soon', 'Expired'] as StatusFilter[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab}
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}{' '}
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums ml-1">
                    {counts[tab]}
                  </span>
                </button>
              )
            )}
          </div>

          {/* Plan Filter */}
          <select
            aria-label="Filter by membership plan"
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          >
            <option value="All">All Plans</option>
            {db.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, phone..."
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Members Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                No matching members found
              </p>
              <p className="text-xs text-slate-500">
                Adjust your search filter or register a new gym member.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Member</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 px-5">Member ID</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Trainer</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map(({ member, status, daysLeft }) => {
                  const plan = planById.get(member.planId);
                  const trainer = member.trainerId
                    ? trainerById.get(member.trainerId)
                    : null;
                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                        {member.memberCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {member.fullName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {member.phone} · {member.gender}, {member.age}y
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <div>{plan?.name || '—'}</div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {plan ? formatPKR(plan.pricePkr) : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {trainer?.fullName || 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        <div>{formatDateShort(member.endDate)}</div>
                        <div className="text-[11px] text-slate-500">
                          {daysLeft < 0
                            ? `${Math.abs(daysLeft)}d overdue`
                            : daysLeft === 0
                              ? 'Today'
                              : `${daysLeft}d remaining`}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={status} />
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingMember(member)}
                            title="View member profile"
                            aria-label={`View ${member.fullName}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickRenew(member)}
                            title="Renew membership"
                            aria-label={`Renew ${member.fullName}`}
                            className="p-1.5 text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 rounded-md transition-colors"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            title="Edit member"
                            aria-label={`Edit ${member.fullName}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(member.id)}
                            title="Delete member"
                            aria-label={`Delete ${member.fullName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Member Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={
          editingMember
            ? `Edit Member · ${editingMember.memberCode}`
            : 'Register New Member'
        }
        subtitle="Manage personal details, plan duration, trainer, and workout assignment"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {formError}
            </div>
          )}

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
                placeholder="e.g. Hamza Yousaf"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@email.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as 'Male' | 'Female')
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  min={12}
                  max={95}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Emergency Contact
              </label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="0300-0000000 (Relation)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Membership Plan *
              </label>
              <select
                value={planId}
                onChange={(e) =>
                  handlePlanOrStartChange(e.target.value, startDate)
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {db.plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatPKR(p.pricePkr)} · {p.durationDays}d)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Trainer
              </label>
              <select
                value={trainerId}
                onChange={(e) => setTrainerId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="">Unassigned</option>
                {db.trainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.specialty})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) =>
                  handlePlanOrStartChange(planId, e.target.value)
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expiry Date (Auto-computed)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Workout Plan
              </label>
              <select
                value={workoutPlanId}
                onChange={(e) => setWorkoutPlanId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="">No workout routine assigned</option>
                {db.workoutPlans.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title} ({w.goal} · {w.difficulty})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Training preferences, medical notes, or locker details..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {!editingMember && (
            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordInitialPayment}
                  onChange={(e) => setRecordInitialPayment(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>
                  Record initial fee payment (
                  {formatPKR(planById.get(planId)?.pricePkr || 0)})
                </span>
              </label>

              {recordInitialPayment && (
                <select
                  aria-label="Initial payment method"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="JazzCash">JazzCash</option>
                  <option value="Easypaisa">Easypaisa</option>
                  <option value="Card">Card</option>
                </select>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              {editingMember ? 'Save Changes' : 'Register Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Member Profile Detail Modal */}
      <Modal
        isOpen={Boolean(viewingMember)}
        onClose={() => setViewingMember(null)}
        title={viewingMember?.fullName || 'Member Profile'}
        subtitle={
          viewingMember
            ? `${viewingMember.memberCode} · Joined ${formatDateShort(viewingMember.joinDate)}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {viewingMember && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Status
                </div>
                <div className="mt-1">
                  <StatusText
                    status={getMembershipStatus(viewingMember.endDate, today)}
                  />
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Current Plan
                </div>
                <div className="mt-1 text-xs font-medium text-slate-900">
                  {planById.get(viewingMember.planId)?.name || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Assigned Trainer
                </div>
                <div className="mt-1 text-xs font-medium text-slate-900">
                  {viewingMember.trainerId
                    ? trainerById.get(viewingMember.trainerId)?.fullName
                    : 'Unassigned'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  Expires
                </div>
                <div className="mt-1 text-xs font-mono font-medium text-slate-900 tabular-nums">
                  {formatDateShort(viewingMember.endDate)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="text-slate-500">Contact & Demographics</div>
                <div className="text-slate-900 font-mono">
                  {viewingMember.phone}
                </div>
                <div className="text-slate-700">
                  {viewingMember.email || 'No email on file'}
                </div>
                <div className="text-slate-600">
                  {viewingMember.gender}, {viewingMember.age} years · Emergency:{' '}
                  {viewingMember.emergencyContact || '—'}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-slate-500">Workout Routine & Notes</div>
                <div className="text-slate-900 font-medium">
                  {viewingMember.workoutPlanId
                    ? workoutById.get(viewingMember.workoutPlanId)?.title
                    : 'No workout plan assigned'}
                </div>
                <div className="text-slate-600">
                  {viewingMember.notes || 'No administrative notes.'}
                </div>
              </div>
            </div>

            {/* Member Payments */}
            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Payment History ({memberPayments.length})
              </h3>
              {memberPayments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No fee transactions logged for this member.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-3">Receipt</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Method</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {memberPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 px-3 font-mono text-slate-700">
                            {p.receiptNo}
                          </td>
                          <td className="py-2 px-3 tabular-nums text-slate-600">
                            {formatDateShort(p.paymentDate)}
                          </td>
                          <td className="py-2 px-3 text-slate-600">
                            {p.method}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-medium text-slate-900 tabular-nums">
                            {formatPKR(p.amountPkr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Member Recent Attendance */}
            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Recent Attendance ({memberAttendance.length})
              </h3>
              {memberAttendance.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No check-ins recorded yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-3 text-xs text-slate-600 font-mono tabular-nums">
                  {memberAttendance.map((a) => (
                    <span
                      key={a.id}
                      className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md"
                    >
                      {formatDateShort(a.date)} · {a.checkInTime}
                      {a.checkOutTime ? `–${a.checkOutTime}` : ' (Active)'}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onQuickCheckIn(viewingMember.id);
                  setViewingMember(null);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Check In Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingMember;
                  setViewingMember(null);
                  onQuickRenew(target);
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                Renew Membership
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Remove Member Record"
        subtitle="This will also remove linked attendance and payment history."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to permanently delete this member record?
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
                if (confirmDeleteId) onDeleteMember(confirmDeleteId);
                setConfirmDeleteId(null);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Delete Member
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
