export type MembershipStatus = 'Active' | 'Expiring Soon' | 'Expired';

export type PaymentMethod =
  | 'Cash'
  | 'Bank Transfer'
  | 'JazzCash'
  | 'Easypaisa'
  | 'Card';

export type PaymentStatus = 'Paid' | 'Pending';

export type WorkoutGoal =
  | 'Hypertrophy'
  | 'Fat Loss'
  | 'Strength & Power'
  | 'General Fitness'
  | 'Mobility';

export type WorkoutDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface MembershipPlan {
  id: string;
  code: string;
  name: string;
  durationDays: number;
  pricePkr: number;
  tierDescription: string;
  accessHours: string;
  includesPersonalTraining: boolean;
  isActive: boolean;
}

export interface Trainer {
  id: string;
  code: string;
  fullName: string;
  specialty: string;
  phone: string;
  email: string;
  shift: string;
  monthlySalaryPkr: number;
  experienceYears: number;
  status: 'Active' | 'On Leave';
  avatarUrl?: string;
}

export interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
  email: string;
  gender: 'Male' | 'Female';
  age: number;
  emergencyContact: string;
  planId: string;
  trainerId: string | null;
  workoutPlanId: string | null;
  joinDate: string;
  startDate: string;
  endDate: string;
  notes: string;
}

export interface Payment {
  id: string;
  receiptNo: string;
  memberId: string;
  planId: string;
  amountPkr: number;
  paymentDate: string;
  method: PaymentMethod;
  status: PaymentStatus;
  notes: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  checkInTime: string; // HH:mm
  checkOutTime: string | null;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
}

export interface WorkoutDay {
  id: string;
  dayLabel: string;
  focus: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: string;
  code: string;
  title: string;
  goal: WorkoutGoal;
  difficulty: WorkoutDifficulty;
  trainerId: string;
  durationWeeks: number;
  days: WorkoutDay[];
}

export interface GymDatabase {
  plans: MembershipPlan[];
  trainers: Trainer[];
  members: Member[];
  payments: Payment[];
  attendance: AttendanceRecord[];
  workoutPlans: WorkoutPlan[];
}

export type ActiveSection =
  | 'overview'
  | 'members'
  | 'trainers'
  | 'plans'
  | 'payments'
  | 'attendance'
  | 'workouts';
