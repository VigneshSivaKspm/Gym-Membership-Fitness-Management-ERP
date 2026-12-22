import Dexie, { type Table } from 'dexie';
import type {
  Branch, DemoUser, MembershipPlan, Member, Membership, Enquiry, TrialVisit,
  MembershipRenewal, MembershipFreeze, MembershipChange, Referral, MemberVisit,
  AccessException, Exercise, WorkoutTemplate, MemberWorkoutPlan, WorkoutLog,
  FitnessGoal, ProgressRecord, FitnessChallenge, Trainer, PtPackage, MemberPtPackage,
  PtCreditTransaction, PtSession, FitnessClass, ClassOccurrence, ClassReservation,
  WorkoutZone, Equipment, MaintenanceRecord, Locker, CleaningTask, Employee,
  EmployeeShift, EmployeeLeave, StaffAttendance, CommissionRecord, StaffPayment,
  Invoice, CustomerPayment, Refund, DiscountOffer, CashClosing, Product,
  ProductBatch, Supplier, PurchaseOrder, StockTransfer, Expense, SupplierBill,
  SupplierPayment, AppDocument, AppNotification, ActivityLog, AppSetting, SequenceCounter,
} from '@/types/models';
import { uid, nowISO } from '@/utils/format';

export class LeoGymDatabase extends Dexie {
  branches!: Table<Branch, string>;
  demoUsers!: Table<DemoUser, string>;
  membershipPlans!: Table<MembershipPlan, string>;
  members!: Table<Member, string>;
  memberships!: Table<Membership, string>;
  enquiries!: Table<Enquiry, string>;
  trialVisits!: Table<TrialVisit, string>;
  membershipRenewals!: Table<MembershipRenewal, string>;
  membershipFreezes!: Table<MembershipFreeze, string>;
  membershipChanges!: Table<MembershipChange, string>;
  referrals!: Table<Referral, string>;
  memberVisits!: Table<MemberVisit, string>;
  accessExceptions!: Table<AccessException, string>;
  exercises!: Table<Exercise, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  memberWorkoutPlans!: Table<MemberWorkoutPlan, string>;
  workoutLogs!: Table<WorkoutLog, string>;
  fitnessGoals!: Table<FitnessGoal, string>;
  progressRecords!: Table<ProgressRecord, string>;
  fitnessChallenges!: Table<FitnessChallenge, string>;
  trainers!: Table<Trainer, string>;
  ptPackages!: Table<PtPackage, string>;
  memberPtPackages!: Table<MemberPtPackage, string>;
  ptCreditTransactions!: Table<PtCreditTransaction, string>;
  ptSessions!: Table<PtSession, string>;
  fitnessClasses!: Table<FitnessClass, string>;
  classOccurrences!: Table<ClassOccurrence, string>;
  classReservations!: Table<ClassReservation, string>;
  workoutZones!: Table<WorkoutZone, string>;
  equipment!: Table<Equipment, string>;
  maintenanceRecords!: Table<MaintenanceRecord, string>;
  lockers!: Table<Locker, string>;
  cleaningTasks!: Table<CleaningTask, string>;
  employees!: Table<Employee, string>;
  employeeShifts!: Table<EmployeeShift, string>;
  employeeLeave!: Table<EmployeeLeave, string>;
  staffAttendance!: Table<StaffAttendance, string>;
  commissionRecords!: Table<CommissionRecord, string>;
  staffPayments!: Table<StaffPayment, string>;
  invoices!: Table<Invoice, string>;
  customerPayments!: Table<CustomerPayment, string>;
  refunds!: Table<Refund, string>;
  offers!: Table<DiscountOffer, string>;
  cashClosings!: Table<CashClosing, string>;
  products!: Table<Product, string>;
  productBatches!: Table<ProductBatch, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  stockTransfers!: Table<StockTransfer, string>;
  expenses!: Table<Expense, string>;
  supplierBills!: Table<SupplierBill, string>;
  supplierPayments!: Table<SupplierPayment, string>;
  documents!: Table<AppDocument, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSetting, string>;
  sequenceCounters!: Table<SequenceCounter, string>;

  constructor() {
    super('leo_gym_erp_db_v1');
    this.version(1).stores({
      branches: 'id, refNo, code, city, status',
      demoUsers: 'id, email, roleId, branchId, status',
      membershipPlans: 'id, refNo, code, category, status',
      members: 'id, refNo, branchId, fullName, phone, assignedTrainerId, status',
      memberships: 'id, refNo, branchId, memberId, planId, startDate, endDate, status',
      enquiries: 'id, refNo, branchId, status, assignedExecutive, nextFollowUp',
      trialVisits: 'id, refNo, branchId, enquiryId, scheduledDate, status',
      membershipRenewals: 'id, refNo, branchId, memberId, existingMembershipId, status',
      membershipFreezes: 'id, refNo, branchId, memberId, membershipId, status',
      membershipChanges: 'id, refNo, branchId, memberId, membershipId, changeType, status',
      referrals: 'id, refNo, branchId, referringMemberId, status',
      memberVisits: 'id, refNo, branchId, memberId, membershipId, checkInTime, status',
      accessExceptions: 'id, refNo, branchId, memberId, timestamp, status',
      exercises: 'id, refNo, category, muscleGroup, status',
      workoutTemplates: 'id, refNo, category, trainerId, status',
      memberWorkoutPlans: 'id, refNo, branchId, memberId, trainerId, status',
      workoutLogs: 'id, refNo, branchId, memberId, logDate, status',
      fitnessGoals: 'id, refNo, branchId, memberId, status',
      progressRecords: 'id, refNo, branchId, memberId, recordDate',
      fitnessChallenges: 'id, refNo, branchId, status',
      trainers: 'id, refNo, branchId, category, status',
      ptPackages: 'id, refNo, status',
      memberPtPackages: 'id, refNo, branchId, memberId, trainerId, status',
      ptCreditTransactions: 'id, refNo, branchId, memberId, memberPtPackageId, type, transactionDate',
      ptSessions: 'id, refNo, branchId, memberId, trainerId, memberPtPackageId, sessionDate, status',
      fitnessClasses: 'id, refNo, category, status',
      classOccurrences: 'id, refNo, branchId, classId, instructorId, sessionDate, status',
      classReservations: 'id, refNo, branchId, occurrenceId, memberId, status',
      workoutZones: 'id, refNo, branchId, zoneType, status',
      equipment: 'id, refNo, branchId, zoneId, category, status',
      maintenanceRecords: 'id, refNo, branchId, equipmentId, priority, status',
      lockers: 'id, refNo, branchId, lockerNumber, currentMemberId, status',
      cleaningTasks: 'id, refNo, branchId, zoneId, scheduledDate, status',
      employees: 'id, refNo, branchId, department, designation, status',
      employeeShifts: 'id, refNo, branchId, employeeId, shiftDate, status',
      employeeLeave: 'id, refNo, branchId, employeeId, startDate, status',
      staffAttendance: 'id, refNo, branchId, employeeId, attendanceDate, status',
      commissionRecords: 'id, refNo, branchId, employeeId, sourceType, status',
      staffPayments: 'id, refNo, branchId, employeeId, period, status',
      invoices: 'id, refNo, branchId, memberId, invoiceType, issueDate, status',
      customerPayments: 'id, refNo, branchId, memberId, invoiceId, paymentDate, status',
      refunds: 'id, refNo, branchId, memberId, invoiceId, status',
      offers: 'id, refNo, code, status',
      cashClosings: 'id, refNo, branchId, businessDate, status',
      products: 'id, refNo, branchId, sku, category, isConsumable, status',
      productBatches: 'id, refNo, branchId, productId, expiryDate, status',
      suppliers: 'id, refNo, city, status',
      purchaseOrders: 'id, refNo, branchId, supplierId, orderDate, status',
      stockTransfers: 'id, refNo, sourceBranchId, destinationBranchId, productId, status',
      expenses: 'id, refNo, branchId, category, expenseDate, status',
      supplierBills: 'id, refNo, branchId, supplierId, billDate, status',
      supplierPayments: 'id, refNo, branchId, supplierId, billId, paymentDate, status',
      documents: 'id, refNo, branchId, category, status',
      notifications: 'id, refNo, branchId, category, priority, isRead, sourceKey, status',
      activityLogs: 'id, timestamp, module, recordRef, actionType, branchId',
      settings: 'key',
      sequenceCounters: 'prefix',
    });
  }
}

export const db = new LeoGymDatabase();

export async function nextRef(prefix: string, includeYear = true): Promise<string> {
  const year = new Date().getFullYear();
  const key = includeYear ? `${prefix}-${year}` : prefix;
  return await db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(key);
    const val = existing ? existing.nextValue : 1;
    await db.sequenceCounters.put({ prefix: key, nextValue: val + 1 });
    return `${key}-${String(val).padStart(4, '0')}`;
  });
}

export async function logActivity(params: {
  module: string;
  recordRef: string;
  actionType: string;
  summary: string;
  demoUser?: string;
  branchId?: string;
  reason?: string;
}): Promise<void> {
  await db.activityLogs.add({
    id: uid(),
    timestamp: nowISO(),
    demoUser: params.demoUser || 'Super Administrator',
    module: params.module,
    recordRef: params.recordRef,
    actionType: params.actionType,
    summary: params.summary,
    reason: params.reason,
    branchId: params.branchId || 'all',
  });
}

export async function getStorageSummary(): Promise<{ table: string; count: number }[]> {
  const entries = db.tables.map(async (t) => ({
    table: t.name,
    count: await t.count(),
  }));
  return Promise.all(entries);
}
