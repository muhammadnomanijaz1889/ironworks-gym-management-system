import { useState, useEffect, useCallback } from 'react';
import {
  AttendanceRecord,
  GymDatabase,
  Member,
  MembershipPlan,
  Payment,
  Trainer,
  WorkoutPlan,
} from '../types/gym';
import { createSeedDatabase } from '../data/seedData';
import { addDaysISO, getCurrentTimeHHMM, getTodayISO } from '../utils/dateUtils';

const STORAGE_KEY = 'ironworks_gym_db_v1';

function loadInitialState(): GymDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GymDatabase>;
      if (
        Array.isArray(parsed.plans) &&
        Array.isArray(parsed.trainers) &&
        Array.isArray(parsed.members) &&
        Array.isArray(parsed.payments) &&
        Array.isArray(parsed.attendance) &&
        Array.isArray(parsed.workoutPlans)
      ) {
        return parsed as GymDatabase;
      }
    }
  } catch (err) {
    console.error('Failed to read saved gym records:', err);
  }
  return createSeedDatabase();
}

export function useGymStore() {
  const [db, setDb] = useState<GymDatabase>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('Failed to persist gym records:', err);
    }
  }, [db]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    setDb(fresh);
  }, []);

  // Members CRUD
  const addMember = useCallback(
    (
      input: Omit<Member, 'id' | 'memberCode'> & {
        recordInitialPayment?: boolean;
        paymentMethod?: Payment['method'];
      }
    ) => {
      const { recordInitialPayment, paymentMethod, ...memberFields } = input;
      const newId = `mem-${Date.now()}`;
      setDb((prev) => {
        const nextNum =
          prev.members.reduce((max, m) => {
            const parsed = parseInt(m.memberCode.replace(/\D/g, ''), 10);
            return Number.isNaN(parsed) ? max : Math.max(max, parsed);
          }, 1000) + 1;

        const newMember: Member = {
          ...memberFields,
          id: newId,
          memberCode: `MEM-${nextNum}`,
        };

        const plan = prev.plans.find((p) => p.id === memberFields.planId);
        let nextPayments = prev.payments;

        if (recordInitialPayment && plan) {
          const nextRcp = prev.payments.length + 89;
          const newPayment: Payment = {
            id: `pay-${Date.now()}`,
            receiptNo: `RCP-2026-${String(nextRcp).padStart(3, '0')}`,
            memberId: newId,
            planId: plan.id,
            amountPkr: plan.pricePkr,
            paymentDate: memberFields.startDate || getTodayISO(),
            method: paymentMethod || 'Cash',
            status: 'Paid',
            notes: `Initial registration (${plan.name})`,
          };
          nextPayments = [newPayment, ...prev.payments];
        }

        return {
          ...prev,
          members: [newMember, ...prev.members],
          payments: nextPayments,
        };
      });
    },
    []
  );

  const updateMember = useCallback((id: string, updates: Partial<Member>) => {
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  }, []);

  const deleteMember = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.id !== id),
      payments: prev.payments.filter((p) => p.memberId !== id),
      attendance: prev.attendance.filter((a) => a.memberId !== id),
    }));
  }, []);

  const renewMemberPlan = useCallback(
    (
      memberId: string,
      planId: string,
      amountPkr: number,
      method: Payment['method'],
      notes = 'Membership renewal'
    ) => {
      setDb((prev) => {
        const member = prev.members.find((m) => m.id === memberId);
        const plan = prev.plans.find((p) => p.id === planId);
        if (!member || !plan) return prev;

        const today = getTodayISO();
        const baseStart = member.endDate >= today ? member.endDate : today;
        const newEnd = addDaysISO(baseStart, plan.durationDays);
        const newStart = member.endDate >= today ? member.startDate : today;

        const nextRcp = prev.payments.length + 89;
        const payment: Payment = {
          id: `pay-${Date.now()}`,
          receiptNo: `RCP-2026-${String(nextRcp).padStart(3, '0')}`,
          memberId,
          planId,
          amountPkr,
          paymentDate: today,
          method,
          status: 'Paid',
          notes,
        };

        return {
          ...prev,
          members: prev.members.map((m) =>
            m.id === memberId
              ? { ...m, planId, startDate: newStart, endDate: newEnd }
              : m
          ),
          payments: [payment, ...prev.payments],
        };
      });
    },
    []
  );

  // Trainers CRUD
  const addTrainer = useCallback((input: Omit<Trainer, 'id' | 'code'>) => {
    setDb((prev) => {
      const nextNum = prev.trainers.length + 1;
      const newTrainer: Trainer = {
        ...input,
        id: `trn-${Date.now()}`,
        code: `TRN-${String(nextNum).padStart(2, '0')}`,
      };
      return {
        ...prev,
        trainers: [...prev.trainers, newTrainer],
      };
    });
  }, []);

  const updateTrainer = useCallback((id: string, updates: Partial<Trainer>) => {
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  }, []);

  const deleteTrainer = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.filter((t) => t.id !== id),
      members: prev.members.map((m) =>
        m.trainerId === id ? { ...m, trainerId: null } : m
      ),
    }));
  }, []);

  // Membership Plans CRUD
  const addPlan = useCallback((input: Omit<MembershipPlan, 'id' | 'code'>) => {
    setDb((prev) => {
      const nextNum = prev.plans.length + 1;
      const newPlan: MembershipPlan = {
        ...input,
        id: `plan-${Date.now()}`,
        code: `PLN-${String(nextNum).padStart(2, '0')}`,
      };
      return {
        ...prev,
        plans: [...prev.plans, newPlan],
      };
    });
  }, []);

  const updatePlan = useCallback((id: string, updates: Partial<MembershipPlan>) => {
    setDb((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
  }, []);

  const deletePlan = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== id),
    }));
  }, []);

  // Payments CRUD
  const addPayment = useCallback(
    (
      input: Omit<Payment, 'id' | 'receiptNo'> & { extendMembership?: boolean }
    ) => {
      const { extendMembership, ...paymentFields } = input;
      setDb((prev) => {
        const nextRcp = prev.payments.length + 89;
        const newPayment: Payment = {
          ...paymentFields,
          id: `pay-${Date.now()}`,
          receiptNo: `RCP-2026-${String(nextRcp).padStart(3, '0')}`,
        };

        let nextMembers = prev.members;
        if (extendMembership && paymentFields.status === 'Paid') {
          const plan = prev.plans.find((p) => p.id === paymentFields.planId);
          if (plan) {
            nextMembers = prev.members.map((m) => {
              if (m.id !== paymentFields.memberId) return m;
              const base =
                m.endDate >= paymentFields.paymentDate
                  ? m.endDate
                  : paymentFields.paymentDate;
              return {
                ...m,
                planId: plan.id,
                startDate:
                  m.endDate >= paymentFields.paymentDate
                    ? m.startDate
                    : paymentFields.paymentDate,
                endDate: addDaysISO(base, plan.durationDays),
              };
            });
          }
        }

        return {
          ...prev,
          payments: [newPayment, ...prev.payments],
          members: nextMembers,
        };
      });
    },
    []
  );

  const markPaymentPaid = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === id ? { ...p, status: 'Paid' } : p
      ),
    }));
  }, []);

  const deletePayment = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  }, []);

  // Attendance Actions
  const checkInMember = useCallback((memberId: string, date = getTodayISO()) => {
    const time = getCurrentTimeHHMM();
    setDb((prev) => {
      const alreadyActive = prev.attendance.some(
        (a) => a.memberId === memberId && a.date === date && !a.checkOutTime
      );
      if (alreadyActive) return prev;

      const record: AttendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        memberId,
        date,
        checkInTime: time,
        checkOutTime: null,
      };
      return {
        ...prev,
        attendance: [record, ...prev.attendance],
      };
    });
  }, []);

  const checkOutMember = useCallback((attendanceId: string) => {
    const time = getCurrentTimeHHMM();
    setDb((prev) => ({
      ...prev,
      attendance: prev.attendance.map((a) =>
        a.id === attendanceId ? { ...a, checkOutTime: time } : a
      ),
    }));
  }, []);

  const deleteAttendance = useCallback((attendanceId: string) => {
    setDb((prev) => ({
      ...prev,
      attendance: prev.attendance.filter((a) => a.id !== attendanceId),
    }));
  }, []);

  // Workout Plans CRUD
  const addWorkoutPlan = useCallback(
    (input: Omit<WorkoutPlan, 'id' | 'code'>) => {
      setDb((prev) => {
        const nextNum = prev.workoutPlans.length + 1;
        const plan: WorkoutPlan = {
          ...input,
          id: `wp-${Date.now()}`,
          code: `WRK-${String(nextNum).padStart(2, '0')}`,
        };
        return {
          ...prev,
          workoutPlans: [plan, ...prev.workoutPlans],
        };
      });
    },
    []
  );

  const updateWorkoutPlan = useCallback(
    (id: string, updates: Partial<WorkoutPlan>) => {
      setDb((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.map((w) =>
          w.id === id ? { ...w, ...updates } : w
        ),
      }));
    },
    []
  );

  const deleteWorkoutPlan = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      workoutPlans: prev.workoutPlans.filter((w) => w.id !== id),
      members: prev.members.map((m) =>
        m.workoutPlanId === id ? { ...m, workoutPlanId: null } : m
      ),
    }));
  }, []);

  return {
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
  };
}
