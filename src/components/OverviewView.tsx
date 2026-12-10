import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { ActiveSection, GymDatabase, Member } from '../types/gym';
import {
  addDaysISO,
  daysRemaining,
  formatDateShort,
  formatDayLabel,
  formatPKR,
  getMembershipStatus,
  getTodayISO,
} from '../utils/dateUtils';
import { StatusText } from './StatusText';

interface OverviewViewProps {
  db: GymDatabase;
  onNavigate: (section: ActiveSection) => void;
  onQuickRenew: (member: Member) => void;
  onCheckOut: (attendanceId: string) => void;
  onQuickCheckIn: (memberId: string) => void;
}

export function OverviewView({
  db,
  onNavigate,
  onQuickRenew,
  onCheckOut,
  onQuickCheckIn,
}: OverviewViewProps) {
  const today = getTodayISO();

  const stats = useMemo(() => {
    const memberStatuses = db.members.map((m) => ({
      member: m,
      status: getMembershipStatus(m.endDate, today),
      daysLeft: daysRemaining(m.endDate, today),
    }));

    const activeCount = memberStatuses.filter(
      (s) => s.status === 'Active'
    ).length;
    const expiringSoon = memberStatuses.filter(
      (s) => s.status === 'Expiring Soon'
    );
    const expired = memberStatuses.filter((s) => s.status === 'Expired');

    const renewalsQueue = [...expiringSoon, ...expired].sort(
      (a, b) => a.daysLeft - b.daysLeft
    );

    const monthPrefix = today.slice(0, 7);
    const monthlyRevenue = db.payments
      .filter((p) => p.status === 'Paid' && p.paymentDate.startsWith(monthPrefix))
      .reduce((sum, p) => sum + p.amountPkr, 0);

    const totalRevenue = db.payments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + p.amountPkr, 0);

    const todayAttendance = db.attendance.filter((a) => a.date === today);
    const currentlyInGym = todayAttendance.filter((a) => !a.checkOutTime).length;

    const activeTrainers = db.trainers.filter(
      (t) => t.status === 'Active'
    ).length;

    // Last 7 days attendance counts
    const sevenDays = Array.from({ length: 7 }, (_, i) => {
      const dateISO = addDaysISO(today, -(6 - i));
      const count = db.attendance.filter((a) => a.date === dateISO).length;
      return {
        dateISO,
        label: formatDayLabel(dateISO),
        shortDate: dateISO.slice(5),
        count,
        isToday: dateISO === today,
      };
    });

    const maxAttendance = Math.max(1, ...sevenDays.map((d) => d.count));

    return {
      totalMembers: db.members.length,
      activeCount,
      expiringCount: expiringSoon.length,
      expiredCount: expired.length,
      renewalsQueue,
      monthlyRevenue,
      totalRevenue,
      todayCheckIns: todayAttendance.length,
      currentlyInGym,
      activeTrainers,
      sevenDays,
      maxAttendance,
      todayAttendance,
    };
  }, [db, today]);

  const planNameById = useMemo(
    () => new Map(db.plans.map((p) => [p.id, p.name])),
    [db.plans]
  );

  const memberById = useMemo(
    () => new Map(db.members.map((m) => [m.id, m])),
    [db.members]
  );

  const recentPayments = useMemo(
    () =>
      [...db.payments]
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
        .slice(0, 5),
    [db.payments]
  );

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip - Single-Elevation Structured Grid */}
      <section
        aria-label="Gym Key Metrics"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Memberships</span>
            <Users className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats.activeCount}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              of {stats.totalMembers} total
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {stats.totalMembers > 0
              ? Math.round((stats.activeCount / stats.totalMembers) * 100)
              : 0}
            % healthy roster standing
          </p>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Renewals & Expired</span>
            <CalendarClock
              className="w-4 h-4 text-slate-400"
              aria-hidden="true"
            />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats.expiringCount + stats.expiredCount}
            </span>
            <span className="text-xs text-[#B45309] font-medium tabular-nums">
              {stats.expiringCount} expiring ·{' '}
              <span className="text-[#DC2626]">{stats.expiredCount} expired</span>
            </span>
          </div>
          <p className="text-xs text-slate-500">
            7-day renewal tracking window
          </p>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>This Month Revenue</span>
            <CreditCard className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {formatPKR(stats.monthlyRevenue)}
            </span>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {formatPKR(stats.totalRevenue)} cumulative collected
          </p>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Today&apos;s Check-Ins</span>
            <UserCheck className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats.todayCheckIns}
            </span>
            <span className="text-xs text-[#15803D] font-medium tabular-nums">
              {stats.currentlyInGym} on floor now
            </span>
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {stats.activeTrainers} trainers active on schedule
          </p>
        </div>
      </section>

      {/* Main 2-Column Analytical Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Membership Expiry & Renewal Queue (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Membership Tracking & Renewals
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Expired memberships and plans expiring within 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>All Members</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            {stats.renewalsQueue.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                All members have active plans beyond the 7-day renewal window.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[12px] font-medium text-slate-500">
                    <th className="py-2.5 px-5">Member</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3">Expiry</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {stats.renewalsQueue.slice(0, 6).map(({ member, status, daysLeft }) => (
                    <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">
                          {member.fullName}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {member.memberCode} · {member.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {planNameById.get(member.planId) || 'Standard'}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        <div>{formatDateShort(member.endDate)}</div>
                        <div className="text-[11px] text-slate-500">
                          {daysLeft < 0
                            ? `${Math.abs(daysLeft)}d overdue`
                            : daysLeft === 0
                              ? 'Expires today'
                              : `${daysLeft}d left`}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <StatusText status={status} />
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onQuickRenew(member)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Renew</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* 7-Day Attendance Volume (5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                7-Day Attendance Volume
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily member check-ins recorded at front desk
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Check-In Desk</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-end">
            <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
              {stats.sevenDays.map((day) => {
                const heightPct = Math.max(
                  8,
                  Math.round((day.count / stats.maxAttendance) * 100)
                );
                return (
                  <div
                    key={day.dateISO}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-xs font-mono font-medium text-slate-700 tabular-nums">
                      {day.count}
                    </span>
                    <div className="w-full flex-1 flex items-end bg-slate-100/70 rounded-md overflow-hidden p-0.5">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-sm transition-all duration-200 ${
                          day.isToday ? 'bg-[#2563EB]' : 'bg-slate-700'
                        }`}
                      />
                    </div>
                    <div className="text-center">
                      <div
                        className={`text-xs font-medium ${
                          day.isToday ? 'text-[#2563EB]' : 'text-slate-600'
                        }`}
                      >
                        {day.label}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {day.shortDate}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom 2-Column Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Floor Attendance */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Today&apos;s Floor Attendance
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {formatDateShort(today)} · {stats.todayCheckIns} check-ins
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Manage Attendance</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {stats.todayAttendance.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  No members checked in yet today.
                </p>
                {db.members[0] && (
                  <button
                    type="button"
                    onClick={() => onQuickCheckIn(db.members[0].id)}
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Log First Check-In
                  </button>
                )}
              </div>
            ) : (
              stats.todayAttendance.slice(0, 5).map((rec) => {
                const member = memberById.get(rec.memberId);
                return (
                  <div
                    key={rec.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {member?.fullName || 'Unknown Member'}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {member?.memberCode} · In {rec.checkInTime}
                        {rec.checkOutTime ? ` · Out ${rec.checkOutTime}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusText
                        status={rec.checkOutTime ? 'Checked Out' : 'Checked In'}
                      />
                      {!rec.checkOutTime && (
                        <button
                          type="button"
                          onClick={() => onCheckOut(rec.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          Check Out
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Fee Payments */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Fee Payments
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest verified receipts and membership settlements
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              <span>Payment Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPayments.map((pay) => {
              const member = memberById.get(pay.memberId);
              const planName = planNameById.get(pay.planId) || 'Membership';
              return (
                <div
                  key={pay.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {member?.fullName || 'Removed Member'}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      <span className="font-mono tabular-nums">
                        {pay.receiptNo}
                      </span>{' '}
                      · {planName} · {pay.method}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                      {formatPKR(pay.amountPkr)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatDateShort(pay.paymentDate)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
