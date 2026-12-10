/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  CalendarCheck,
  CreditCard,
  Dumbbell,
  Layers,
  LayoutDashboard,
  Menu,
  RotateCcw,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ActiveSection, Member } from './types/gym';
import { useGymStore } from './store/useGymStore';
import { OverviewView } from './components/OverviewView';
import { MembersView } from './components/MembersView';
import { TrainersView } from './components/TrainersView';
import { PlansView } from './components/PlansView';
import { PaymentsView } from './components/PaymentsView';
import { AttendanceView } from './components/AttendanceView';
import { WorkoutsView } from './components/WorkoutsView';
import { RenewModal } from './components/RenewModal';
import { Modal } from './components/Modal';

const NAV_ITEMS: {
  id: ActiveSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'trainers', label: 'Trainers', icon: UserCheck },
  { id: 'plans', label: 'Membership Plans', icon: Layers },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'workouts', label: 'Workout Plans', icon: Dumbbell },
];

export default function App() {
  const {
    db,
    resetDemoData,
    addMember,
    updateMember,
    deleteMember,
    renewMemberPlan,
    addTrainer,
    updateTrainer,
    deleteTrainer,
    addPlan,
    updatePlan,
    deletePlan,
    addPayment,
    markPaymentPaid,
    deletePayment,
    checkInMember,
    checkOutMember,
    deleteAttendance,
    addWorkoutPlan,
    updateWorkoutPlan,
    deleteWorkoutPlan,
  } = useGymStore();

  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [renewTarget, setRenewTarget] = useState<Member | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeSection) || NAV_ITEMS[0];

  const handleSelectSection = (id: ActiveSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="h-14 px-6 border-b border-slate-200 flex items-center justify-between">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                handleSelectSection('overview');
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              Ironworks Gym
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation Links */}
          <nav
            aria-label="Primary Sidebar Navigation"
            className="p-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Attribution & Reset Footer */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-[11px] leading-relaxed text-slate-500">
            <div className="font-medium text-slate-700">
              Bahria University Lahore
            </div>
            <div>DBMS Project · Suleman (048-L), Noman (036), Muneeb (042)</div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Sample Data</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg lg:hidden"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap hidden sm:inline">
                Ironworks Gym
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleSelectSection(
                  activeSection === 'attendance' ? 'members' : 'attendance'
                )
              }
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {activeSection === 'attendance'
                ? 'Manage Members'
                : 'Front-Desk Check-In'}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewView
              db={db}
              onNavigate={handleSelectSection}
              onQuickRenew={(m) => setRenewTarget(m)}
              onCheckOut={checkOutMember}
              onQuickCheckIn={(id) => checkInMember(id)}
            />
          )}

          {activeSection === 'members' && (
            <MembersView
              db={db}
              onAddMember={addMember}
              onUpdateMember={updateMember}
              onDeleteMember={deleteMember}
              onQuickRenew={(m) => setRenewTarget(m)}
              onQuickCheckIn={(id) => checkInMember(id)}
            />
          )}

          {activeSection === 'trainers' && (
            <TrainersView
              db={db}
              onAddTrainer={addTrainer}
              onUpdateTrainer={updateTrainer}
              onDeleteTrainer={deleteTrainer}
            />
          )}

          {activeSection === 'plans' && (
            <PlansView
              db={db}
              onAddPlan={addPlan}
              onUpdatePlan={updatePlan}
              onDeletePlan={deletePlan}
            />
          )}

          {activeSection === 'payments' && (
            <PaymentsView
              db={db}
              onAddPayment={addPayment}
              onMarkPaid={markPaymentPaid}
              onDeletePayment={deletePayment}
            />
          )}

          {activeSection === 'attendance' && (
            <AttendanceView
              db={db}
              onCheckIn={checkInMember}
              onCheckOut={checkOutMember}
              onDeleteAttendance={deleteAttendance}
            />
          )}

          {activeSection === 'workouts' && (
            <WorkoutsView
              db={db}
              onAddWorkoutPlan={addWorkoutPlan}
              onUpdateWorkoutPlan={updateWorkoutPlan}
              onDeleteWorkoutPlan={deleteWorkoutPlan}
            />
          )}
        </main>
      </div>

      {/* Shared Quick Renewal Modal */}
      <RenewModal
        member={renewTarget}
        plans={db.plans}
        onClose={() => setRenewTarget(null)}
        onConfirmRenew={renewMemberPlan}
      />

      {/* Reset Sample Data Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Sample Data"
        subtitle="Restore the initial gym roster, trainers, plans, payments, and attendance"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            This will replace any edits you made in this browser with the default
            demo dataset.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmResetOpen(false);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              Restore Sample Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
