import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  GymDatabase,
  Payment,
  PaymentMethod,
  PaymentStatus,
} from '../types/gym';
import {
  downloadCSV,
  formatDateShort,
  formatPKR,
  getTodayISO,
} from '../utils/dateUtils';
import { StatusText } from './StatusText';
import { Modal } from './Modal';

interface PaymentsViewProps {
  db: GymDatabase;
  onAddPayment: (
    input: Omit<Payment, 'id' | 'receiptNo'> & { extendMembership?: boolean }
  ) => void;
  onMarkPaid: (id: string) => void;
  onDeletePayment: (id: string) => void;
}

export function PaymentsView({
  db,
  onAddPayment,
  onMarkPaid,
  onDeletePayment,
}: PaymentsViewProps) {
  const today = getTodayISO();
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  // Payment form state
  const [memberId, setMemberId] = useState(db.members[0]?.id || '');
  const [planId, setPlanId] = useState(
    db.members[0]?.planId || db.plans[0]?.id || ''
  );
  const [amountPkr, setAmountPkr] = useState(() => {
    const p = db.plans.find((pl) => pl.id === db.members[0]?.planId);
    return String(p?.pricePkr || db.plans[0]?.pricePkr || 4500);
  });
  const [paymentDate, setPaymentDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [status, setStatus] = useState<PaymentStatus>('Paid');
  const [extendMembership, setExtendMembership] = useState(true);
  const [notes, setNotes] = useState('');

  const memberById = useMemo(
    () => new Map(db.members.map((m) => [m.id, m])),
    [db.members]
  );
  const planById = useMemo(
    () => new Map(db.plans.map((p) => [p.id, p])),
    [db.plans]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.payments]
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
      .filter((p) => {
        if (methodFilter !== 'All' && p.method !== methodFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (!q) return true;
        const member = memberById.get(p.memberId);
        return (
          p.receiptNo.toLowerCase().includes(q) ||
          (member?.fullName.toLowerCase().includes(q) ?? false) ||
          (member?.memberCode.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.payments, search, methodFilter, statusFilter, memberById]);

  const summary = useMemo(() => {
    const monthPrefix = today.slice(0, 7);
    const paidAll = db.payments.filter((p) => p.status === 'Paid');
    const totalCollected = paidAll.reduce((s, p) => s + p.amountPkr, 0);
    const thisMonth = paidAll
      .filter((p) => p.paymentDate.startsWith(monthPrefix))
      .reduce((s, p) => s + p.amountPkr, 0);
    const pendingSum = db.payments
      .filter((p) => p.status === 'Pending')
      .reduce((s, p) => s + p.amountPkr, 0);
    const filteredSum = filtered
      .filter((p) => p.status === 'Paid')
      .reduce((s, p) => s + p.amountPkr, 0);

    return {
      totalCollected,
      thisMonth,
      pendingSum,
      filteredSum,
      txCount: filtered.length,
    };
  }, [db.payments, filtered, today]);

  const openNewPayment = () => {
    const firstMember = db.members[0];
    const initialPlan =
      db.plans.find((p) => p.id === firstMember?.planId) || db.plans[0];
    setMemberId(firstMember?.id || '');
    setPlanId(initialPlan?.id || '');
    setAmountPkr(String(initialPlan?.pricePkr || 4500));
    setPaymentDate(today);
    setMethod('Cash');
    setStatus('Paid');
    setExtendMembership(true);
    setNotes('');
    setIsFormOpen(true);
  };

  const handleMemberChange = (nextMemberId: string) => {
    setMemberId(nextMemberId);
    const m = memberById.get(nextMemberId);
    if (m) {
      setPlanId(m.planId);
      const p = planById.get(m.planId);
      if (p) setAmountPkr(String(p.pricePkr));
    }
  };

  const handlePlanChange = (nextPlanId: string) => {
    setPlanId(nextPlanId);
    const p = planById.get(nextPlanId);
    if (p) setAmountPkr(String(p.pricePkr));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId || !planId) return;
    onAddPayment({
      memberId,
      planId,
      amountPkr: Math.max(0, Number(amountPkr) || 0),
      paymentDate,
      method,
      status,
      notes: notes.trim() || 'Membership fee payment',
      extendMembership,
    });
    setIsFormOpen(false);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `gym-payments-${today}.csv`,
      ['Receipt No', 'Date', 'Member ID', 'Member Name', 'Plan', 'Method', 'Amount (PKR)', 'Status', 'Notes'],
      filtered.map((p) => {
        const m = memberById.get(p.memberId);
        const pl = planById.get(p.planId);
        return [
          p.receiptNo,
          p.paymentDate,
          m?.memberCode || '',
          m?.fullName || '',
          pl?.name || '',
          p.method,
          p.amountPkr,
          p.status,
          p.notes,
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Financial Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Total Collected</div>
          <div className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatPKR(summary.totalCollected)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">This Month</div>
          <div className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatPKR(summary.thisMonth)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Pending Invoices</div>
          <div className="font-display text-xl font-bold text-[#B45309] mt-1 tabular-nums">
            {formatPKR(summary.pendingSum)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Filtered Ledger ({summary.txCount})</div>
          <div className="font-display text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatPKR(summary.filteredSum)}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter payments by status"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(['All', 'Paid', 'Pending'] as const).map((tab) => (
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

          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) =>
              setMethodFilter(e.target.value as 'All' | PaymentMethod)
            }
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg"
          >
            <option value="All">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="JazzCash">JazzCash</option>
            <option value="Easypaisa">Easypaisa</option>
            <option value="Card">Card</option>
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
              placeholder="Search receipt or member..."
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
            onClick={openNewPayment}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                No payment records found
              </p>
              <button
                type="button"
                onClick={openNewPayment}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Record Payment</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 px-5">Receipt No.</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((pay) => {
                  const member = memberById.get(pay.memberId);
                  const plan = planById.get(pay.planId);
                  return (
                    <tr
                      key={pay.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {pay.receiptNo}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShort(pay.paymentDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 text-xs">
                          {member?.fullName || 'Removed Member'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {member?.memberCode || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {plan?.name || 'Membership'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {pay.method}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatPKR(pay.amountPkr)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={pay.status} />
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(pay)}
                            title="View receipt"
                            aria-label={`View receipt ${pay.receiptNo}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          {pay.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(pay.id)}
                              title="Mark as paid"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeletePayment(pay.id)}
                            title="Delete payment record"
                            aria-label={`Delete ${pay.receiptNo}`}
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

      {/* Record Payment Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title="Record Fee Payment"
        subtitle="Log a member fee receipt and optionally extend their active plan"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Member *
              </label>
              <select
                required
                value={memberId}
                onChange={(e) => handleMemberChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} · {m.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Membership Plan *
              </label>
              <select
                required
                value={planId}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {db.plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatPKR(p.pricePkr)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount (PKR) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={amountPkr}
                onChange={(e) => setAmountPkr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Method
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

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes / Transaction Ref
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. JazzCash TID 882910"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={extendMembership}
                  onChange={(e) => setExtendMembership(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>
                  Automatically extend member&apos;s plan expiry date on Paid settlement
                </span>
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
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        isOpen={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title="Payment Receipt"
        subtitle={receiptPayment?.receiptNo}
        maxWidthClass="max-w-md"
      >
        {receiptPayment && (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg p-5 space-y-4 bg-slate-50/50">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="font-display font-bold text-slate-900">
                    Ironworks Gym
                  </div>
                  <div className="text-xs text-slate-500">
                    Official Membership Fee Receipt
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-slate-700">
                  {receiptPayment.receiptNo}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Member</span>
                  <span className="font-medium text-slate-900">
                    {memberById.get(receiptPayment.memberId)?.fullName || '—'} (
                    {memberById.get(receiptPayment.memberId)?.memberCode || '—'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Plan</span>
                  <span className="font-medium text-slate-900">
                    {planById.get(receiptPayment.planId)?.name || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {formatDateShort(receiptPayment.paymentDate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method</span>
                  <span className="text-slate-900">{receiptPayment.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <StatusText status={receiptPayment.status} />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Total Paid
                </span>
                <span className="font-display text-lg font-bold text-slate-900 tabular-nums">
                  {formatPKR(receiptPayment.amountPkr)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
