import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  LogIn,
  LogOut,
  Search,
  Trash2,
} from 'lucide-react';
import { GymDatabase } from '../types/gym';
import {
  calculateDurationLabel,
  downloadCSV,
  formatDateShort,
  getMembershipStatus,
  getTodayISO,
} from '../utils/dateUtils';
import { StatusText } from './StatusText';

interface AttendanceViewProps {
  db: GymDatabase;
  onCheckIn: (memberId: string, date?: string) => void;
  onCheckOut: (attendanceId: string) => void;
  onDeleteAttendance: (attendanceId: string) => void;
}

export function AttendanceView({
  db,
  onCheckIn,
  onCheckOut,
  onDeleteAttendance,
}: AttendanceViewProps) {
  const today = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAllDates, setShowAllDates] = useState(false);
  const [search, setSearch] = useState('');
  const [quickMemberId, setQuickMemberId] = useState(db.members[0]?.id || '');

  const memberById = useMemo(
    () => new Map(db.members.map((m) => [m.id, m])),
    [db.members]
  );

  const selectedQuickMember = memberById.get(quickMemberId);
  const selectedQuickStatus = selectedQuickMember
    ? getMembershipStatus(selectedQuickMember.endDate, today)
    : null;

  const activeTodayIds = useMemo(() => {
    return new Set(
      db.attendance
        .filter((a) => a.date === selectedDate && !a.checkOutTime)
        .map((a) => a.memberId)
    );
  }, [db.attendance, selectedDate]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...db.attendance]
      .sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        if (d !== 0) return d;
        return b.checkInTime.localeCompare(a.checkInTime);
      })
      .filter((a) => {
        if (!showAllDates && a.date !== selectedDate) return false;
        if (!q) return true;
        const m = memberById.get(a.memberId);
        return (
          (m?.fullName.toLowerCase().includes(q) ?? false) ||
          (m?.memberCode.toLowerCase().includes(q) ?? false)
        );
      });
  }, [db.attendance, showAllDates, selectedDate, search, memberById]);

  const dayStats = useMemo(() => {
    const dayRecords = db.attendance.filter((a) => a.date === selectedDate);
    const activeFloor = dayRecords.filter((a) => !a.checkOutTime).length;
    const completed = dayRecords.filter((a) => Boolean(a.checkOutTime)).length;
    return {
      total: dayRecords.length,
      activeFloor,
      completed,
    };
  }, [db.attendance, selectedDate]);

  const handleQuickCheckIn = () => {
    if (!quickMemberId) return;
    onCheckIn(quickMemberId, selectedDate);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `gym-attendance-${showAllDates ? 'all' : selectedDate}.csv`,
      ['Date', 'Member ID', 'Member Name', 'Check-In', 'Check-Out', 'Duration'],
      filteredRecords.map((a) => {
        const m = memberById.get(a.memberId);
        return [
          a.date,
          m?.memberCode || '',
          m?.fullName || '',
          a.checkInTime,
          a.checkOutTime || 'Active',
          calculateDurationLabel(a.checkInTime, a.checkOutTime),
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Front-Desk Quick Check-In Console */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Front-Desk Check-In Console
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {formatDateShort(selectedDate)} · {dayStats.total} total check-ins ·{' '}
              {dayStats.activeFloor} currently on floor · {dayStats.completed}{' '}
              completed
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Select member to check in"
              value={quickMemberId}
              onChange={(e) => setQuickMemberId(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg min-w-[240px]"
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberCode} · {m.fullName} (
                  {getMembershipStatus(m.endDate, today)})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!quickMemberId || activeTodayIds.has(quickMemberId)}
              onClick={handleQuickCheckIn}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {activeTodayIds.has(quickMemberId)
                  ? 'Already Checked In'
                  : 'Check In Member'}
              </span>
            </button>
          </div>
        </div>

        {selectedQuickStatus === 'Expired' && (
          <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <strong>{selectedQuickMember?.fullName}</strong> has an expired
              membership (ended {formatDateShort(selectedQuickMember?.endDate || '')}
              ). Supervisor override check-in is permitted, or renew from the Members tab.
            </span>
          </div>
        )}
      </section>

      {/* Filter & Date Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setShowAllDates(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                !showAllDates
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Selected Date
            </button>
            <button
              type="button"
              onClick={() => setShowAllDates(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                showAllDates
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All History
            </button>
          </div>

          {!showAllDates && (
            <input
              type="date"
              aria-label="Attendance date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg"
            />
          )}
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
              placeholder="Search member name or ID..."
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
        </div>
      </div>

      {/* Attendance Log Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {filteredRecords.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No attendance records logged for this filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Check-In</th>
                  <th className="py-3 px-4">Check-Out</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((rec) => {
                  const member = memberById.get(rec.memberId);
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShort(rec.date)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 text-xs">
                          {member?.fullName || 'Removed Member'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {member?.memberCode || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {rec.checkInTime}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {rec.checkOutTime || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {calculateDurationLabel(rec.checkInTime, rec.checkOutTime)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText
                          status={
                            rec.checkOutTime ? 'Checked Out' : 'Checked In'
                          }
                        />
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          {!rec.checkOutTime && (
                            <button
                              type="button"
                              onClick={() => onCheckOut(rec.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                            >
                              <LogOut className="w-3 h-3" aria-hidden="true" />
                              <span>Check Out</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteAttendance(rec.id)}
                            aria-label="Delete attendance record"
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
    </div>
  );
}
