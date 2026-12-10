import React, { useEffect, useState } from 'react';
import { Member, MembershipPlan, PaymentMethod } from '../types/gym';
import { addDaysISO, formatDateShort, formatPKR, getTodayISO } from '../utils/dateUtils';
import { Modal } from './Modal';

interface RenewModalProps {
  member: Member | null;
  plans: MembershipPlan[];
  onClose: () => void;
  onConfirmRenew: (
    memberId: string,
    planId: string,
    amountPkr: number,
    method: PaymentMethod,
    notes: string
  ) => void;
}

export function RenewModal({
  member,
  plans,
  onClose,
  onConfirmRenew,
}: RenewModalProps) {
  const [planId, setPlanId] = useState('');
  const [amountPkr, setAmountPkr] = useState('4500');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('Membership renewal');

  useEffect(() => {
    if (!member) return;
    const plan = plans.find((p) => p.id === member.planId) || plans[0];
    setPlanId(plan?.id || '');
    setAmountPkr(String(plan?.pricePkr || 4500));
    setMethod('Cash');
    setNotes('Membership renewal');
  }, [member, plans]);

  if (!member) return null;

  const selectedPlan = plans.find((p) => p.id === planId);
  const today = getTodayISO();
  const baseStart = member.endDate >= today ? member.endDate : today;
  const projectedEnd = selectedPlan
    ? addDaysISO(baseStart, selectedPlan.durationDays)
    : member.endDate;

  const handlePlanChange = (nextId: string) => {
    setPlanId(nextId);
    const p = plans.find((pl) => pl.id === nextId);
    if (p) setAmountPkr(String(p.pricePkr));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planId) return;
    onConfirmRenew(
      member.id,
      planId,
      Math.max(0, Number(amountPkr) || 0),
      method,
      notes.trim() || 'Membership renewal'
    );
    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(member)}
      onClose={onClose}
      title={`Renew Membership · ${member.fullName}`}
      subtitle={`${member.memberCode} · Current expiry ${formatDateShort(member.endDate)}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Renewal Plan
          </label>
          <select
            value={planId}
            onChange={(e) => handlePlanChange(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            {plans
              .filter((p) => p.isActive || p.id === member.planId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatPKR(p.pricePkr)} · {p.durationDays}d)
                </option>
              ))}
          </select>
        </div>

        <div className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center justify-between">
          <span className="text-slate-600">New Projected Expiry</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {formatDateShort(projectedEnd)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Fee Amount (PKR)
            </label>
            <input
              type="number"
              min={0}
              value={amountPkr}
              onChange={(e) => setAmountPkr(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="JazzCash">JazzCash</option>
              <option value="Easypaisa">Easypaisa</option>
              <option value="Card">Card</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Receipt Note
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
          >
            Confirm Renewal & Log Receipt
          </button>
        </div>
      </form>
    </Modal>
  );
}
