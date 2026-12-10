import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { GymDatabase, MembershipPlan } from '../types/gym';
import { formatPKR } from '../utils/dateUtils';
import { StatusText } from './StatusText';
import { Modal } from './Modal';

interface PlansViewProps {
  db: GymDatabase;
  onAddPlan: (input: Omit<MembershipPlan, 'id' | 'code'>) => void;
  onUpdatePlan: (id: string, updates: Partial<MembershipPlan>) => void;
  onDeletePlan: (id: string) => void;
}

export function PlansView({
  db,
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
}: PlansViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [deleteBlockedMsg, setDeleteBlockedMsg] = useState('');

  const [name, setName] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [pricePkr, setPricePkr] = useState('4500');
  const [accessHours, setAccessHours] = useState('06:00 AM – 10:00 PM');
  const [tierDescription, setTierDescription] = useState('');
  const [includesPT, setIncludesPT] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const memberCountByPlan = useMemo(() => {
    const map = new Map<string, number>();
    db.members.forEach((m) => {
      map.set(m.planId, (map.get(m.planId) || 0) + 1);
    });
    return map;
  }, [db.members]);

  const openAdd = () => {
    setEditingPlan(null);
    setName('');
    setDurationDays('30');
    setPricePkr('4500');
    setAccessHours('06:00 AM – 10:00 PM');
    setTierDescription('');
    setIncludesPT(false);
    setIsActive(true);
    setIsFormOpen(true);
  };

  const openEdit = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setName(plan.name);
    setDurationDays(String(plan.durationDays));
    setPricePkr(String(plan.pricePkr));
    setAccessHours(plan.accessHours);
    setTierDescription(plan.tierDescription);
    setIncludesPT(plan.includesPersonalTraining);
    setIsActive(plan.isActive);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      durationDays: Math.max(1, Number(durationDays) || 30),
      pricePkr: Math.max(0, Number(pricePkr) || 0),
      accessHours: accessHours.trim() || 'All Operating Hours',
      tierDescription: tierDescription.trim(),
      includesPersonalTraining: includesPT,
      isActive,
    };

    if (editingPlan) {
      onUpdatePlan(editingPlan.id, payload);
    } else {
      onAddPlan(payload);
    }
    setIsFormOpen(false);
  };

  const handleDeleteAttempt = (plan: MembershipPlan) => {
    const count = memberCountByPlan.get(plan.id) || 0;
    if (count > 0) {
      setDeleteBlockedMsg(
        `"${plan.name}" currently has ${count} enrolled member(s). Reassign those members or mark the plan as Archived instead.`
      );
      return;
    }
    onDeletePlan(plan.id);
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Membership Plans Catalog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure plan durations, PKR pricing tiers, and personal training eligibility
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create Plan</span>
        </button>
      </div>

      {deleteBlockedMsg && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs">
          <span>{deleteBlockedMsg}</span>
          <button
            type="button"
            onClick={() => setDeleteBlockedMsg('')}
            className="font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Plans Table / Structured Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {db.plans.map((plan) => {
          const enrolled = memberCountByPlan.get(plan.id) || 0;
          return (
            <article
              key={plan.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    {plan.code} · {plan.durationDays} days
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {plan.tierDescription || 'Standard gym membership tier'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-xl font-bold text-slate-900 tabular-nums">
                    {formatPKR(plan.pricePkr)}
                  </div>
                  <div className="mt-1">
                    <StatusText status={plan.isActive ? 'Active' : 'Archived'} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                <div>
                  <div className="text-slate-500">Access Hours</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {plan.accessHours}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Trainer Coaching</div>
                  <div className="font-medium text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    {plan.includesPersonalTraining ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                        <span>Included</span>
                      </>
                    ) : (
                      <span className="text-slate-500">Floor Only</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500">Enrolled Members</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {enrolled}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePlan(plan.id, { isActive: !plan.isActive })
                  }
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline"
                >
                  {plan.isActive ? 'Archive Plan' : 'Activate Plan'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(plan)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAttempt(plan)}
                    aria-label={`Delete ${plan.name}`}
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

      {/* Add / Edit Plan Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={
          editingPlan
            ? `Edit Plan · ${editingPlan.code}`
            : 'Create Membership Plan'
        }
        subtitle="Define plan billing duration, PKR fee, and facility access rules"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Plan Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Semi-Annual Pro"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Days) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Price (PKR) *
              </label>
              <input
                type="number"
                min={0}
                step={100}
                required
                value={pricePkr}
                onChange={(e) => setPricePkr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Access Hours
              </label>
              <input
                type="text"
                value={accessHours}
                onChange={(e) => setAccessHours(e.target.value)}
                placeholder="06:00 AM – 10:00 PM"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tier Description
              </label>
              <textarea
                rows={2}
                value={tierDescription}
                onChange={(e) => setTierDescription(e.target.value)}
                placeholder="Describe included equipment, locker access, or trainer guidance..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includesPT}
                  onChange={(e) => setIncludesPT(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Includes Personal Trainer Check-Ins</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Active for New Registrations</span>
              </label>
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
              {editingPlan ? 'Save Plan' : 'Create Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
