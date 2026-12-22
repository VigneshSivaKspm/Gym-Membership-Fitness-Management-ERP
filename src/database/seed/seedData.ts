import { addDays, subDays, format } from 'date-fns';
import { db } from '../db';
import { uid, rupeesToPaise } from '@/utils/format';
import { computeMembershipEndDate } from '@/domain/calculations';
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
  SupplierPayment, AppNotification, SequenceCounter,
} from '@/types/models';

const dStr = (offsetDays: number) => format(addDays(new Date(), offsetDays), 'yyyy-MM-dd');
const dtStr = (offsetDays: number, hour: number, min = 0) => {
  const d = addDays(new Date(), offsetDays);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
};
const pick = <T,>(arr: T[], idx: number): T => arr[idx % arr.length];

const FIRST_NAMES = [
  'Aarav', 'Vetri', 'Karthik', 'Priya', 'Divya', 'Suresh', 'Nandhini', 'Pradeep',
  'Harini', 'Vikram', 'Ananya', 'Deepak', 'Kavya', 'Rohan', 'Meera', 'Arjun',
  'Sneha', 'Sathish', 'Lakshmi', 'Vishnu', 'Revathi', 'Manoj', 'Bhuvana', 'Gokul',
  'Shruti', 'Ramesh', 'Gayathri', 'Naveen', 'Aishwarya', 'Dinesh', 'Keerthi', 'Balaji',
  'Pooja', 'Saravanan', 'Nithya', 'Ashwin', 'Swathi', 'Madhan', 'Janani', 'Ragul',
];
const LAST_NAMES = [
  'Kumar', 'Selvan', 'Raj', 'Anand', 'Mohan', 'Velu', 'Raman', 'Krishnan',
  'Sundaram', 'Murugan', 'Natarajan', 'Subramanian', 'Venkatesh', 'Pillai', 'Iyer', 'Balan',
  'Prakash', 'Shankar', 'Ganesh', 'Sekar',
];

const fullName = (i: number) => `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7 + Math.floor(i / 4)) % LAST_NAMES.length]}`;
const maskedPh = (i: number) => `XXXXXX${String(1000 + ((i * 73) % 8999))}`;
const emailOf = (name: string, i: number) => `${name.toLowerCase().replace(/\s+/g, '.')}.${i}@example.com`;

export async function seedDatabase(force = false): Promise<boolean> {
  const existingBranches = await db.branches.count();
  if (existingBranches > 0 && !force) {
    return false;
  }

  const now = new Date().toISOString();
  const base = (refNo: string, branchId: string, status = 'Active') => ({
    id: uid(),
    refNo,
    branchId,
    status,
    createdAt: now,
    updatedAt: now,
    createdBy: 'System Seed',
    updatedBy: 'System Seed',
  });

  // 1. Branches (5)
  const branchConfigs = [
    { name: 'LEO Fitness – Erode', code: 'ERD', city: 'Erode', location: 'Perundurai Road, Near Bus Stand', mgr: 'Suresh Velu', cap: 120, lockers: 30 },
    { name: 'LEO Fitness – Coimbatore', code: 'CBE', city: 'Coimbatore', location: 'Avinashi Road, Peelamedu', mgr: 'Arjun Kumar', cap: 160, lockers: 30 },
    { name: 'LEO Fitness – Salem', code: 'SLM', city: 'Salem', location: 'Five Roads, Meyyanur', mgr: 'Karthik Selvan', cap: 110, lockers: 20 },
    { name: 'LEO Fitness – Tiruppur', code: 'TPR', city: 'Tiruppur', location: 'Kumaran Road, Town Hall', mgr: 'Pradeep Anand', cap: 95, lockers: 20 },
    { name: 'LEO Fitness – Chennai', code: 'CHN', city: 'Chennai', location: 'Anna Nagar 2nd Avenue', mgr: 'Divya Mohan', cap: 200, lockers: 20 },
  ];

  const branches: Branch[] = branchConfigs.map((b, i) => ({
    ...base(`BRN-${String(i + 1).padStart(3, '0')}`, 'global', 'Active'),
    name: b.name,
    code: b.code,
    city: b.city,
    location: b.location,
    phone: `XXXXXX${3100 + i}`,
    email: `${b.code.toLowerCase()}@leofitness.example.com`,
    managerName: b.mgr,
    openingTime: '05:30',
    closingTime: '22:00',
    capacity: b.cap,
    lockerCount: b.lockers,
  }));
  const branchIds = branches.map((b) => b.id);

  // 2. Demo Users (14)
  const demoUsers: DemoUser[] = [
    { id: uid(), name: 'Super Administrator', email: 'admin@leofitness.example.com', roleId: 'super_admin', branchId: 'all', title: 'Platform Administrator', status: 'Active' },
    { id: uid(), name: 'Vikram Natarajan', email: 'owner@leofitness.example.com', roleId: 'gym_owner', branchId: 'all', title: 'Managing Director', status: 'Active' },
    { id: uid(), name: 'Suresh Velu', email: 'suresh.velu@leofitness.example.com', roleId: 'branch_manager', branchId: branchIds[0], title: 'Branch Manager – Erode', status: 'Active' },
    { id: uid(), name: 'Arjun Kumar', email: 'arjun.kumar@leofitness.example.com', roleId: 'personal_trainer', branchId: branchIds[1], title: 'Senior Fitness Trainer', status: 'Active' },
    { id: uid(), name: 'Karthik Selvan', email: 'karthik.selvan@leofitness.example.com', roleId: 'personal_trainer', branchId: branchIds[2], title: 'Strength Training Coach', status: 'Active' },
    { id: uid(), name: 'Nandhini Raj', email: 'nandhini.raj@leofitness.example.com', roleId: 'class_instructor', branchId: branchIds[0], title: 'Group Fitness Instructor', status: 'Active' },
    { id: uid(), name: 'Priya Sundaram', email: 'priya.s@leofitness.example.com', roleId: 'membership_exec', branchId: branchIds[0], title: 'Membership Executive', status: 'Active' },
    { id: uid(), name: 'Kavya Krishnan', email: 'kavya.k@leofitness.example.com', roleId: 'receptionist', branchId: branchIds[0], title: 'Front Desk Receptionist', status: 'Active' },
    { id: uid(), name: 'Deepak Balan', email: 'deepak.b@leofitness.example.com', roleId: 'cashier', branchId: branchIds[1], title: 'Billing & POS Cashier', status: 'Active' },
    { id: uid(), name: 'Manoj Sekar', email: 'manoj.s@leofitness.example.com', roleId: 'equipment_manager', branchId: 'all', title: 'Equipment & Inventory Manager', status: 'Active' },
    { id: uid(), name: 'Meera Iyer', email: 'meera.i@leofitness.example.com', roleId: 'accountant', branchId: 'all', title: 'Senior Accountant', status: 'Active' },
    { id: uid(), name: 'Pradeep Anand', email: 'pradeep.a@leofitness.example.com', roleId: 'branch_manager', branchId: branchIds[3], title: 'Branch Manager – Tiruppur', status: 'Active' },
    { id: uid(), name: 'Divya Mohan', email: 'divya.m@leofitness.example.com', roleId: 'branch_manager', branchId: branchIds[4], title: 'Branch Manager – Chennai', status: 'Active' },
    { id: uid(), name: 'Aarav Kumar', email: 'aarav.member@example.com', roleId: 'demo_member', branchId: branchIds[0], title: 'Demo Member', status: 'Active' },
  ];

  // 3. Membership Plans (10)
  const planDefs = [
    { code: 'DAY-01', name: 'Day Pass', desc: 'Single eligible gym visit with basic facility access.', val: 1, unit: 'Days' as const, price: 250, join: 0, offPeak: false, cls: false, pt: 0, freeze: false, maxFreeze: 0, maxBen: 1, cat: 'Day Pass' as const, visitLimit: 1 },
    { code: 'MON-01', name: 'Monthly Fitness Plan', desc: 'One-month validity with full gym floor and eligible classes.', val: 1, unit: 'Months' as const, price: 1499, join: 500, offPeak: false, cls: true, pt: 0, freeze: false, maxFreeze: 0, maxBen: 1, cat: 'Standard' as const },
    { code: 'QTR-03', name: 'Quarterly Fitness Plan', desc: 'Three-month validity with group class access.', val: 3, unit: 'Months' as const, price: 3999, join: 500, offPeak: false, cls: true, pt: 0, freeze: true, maxFreeze: 15, maxBen: 1, cat: 'Standard' as const },
    { code: 'HLF-06', name: 'Half-Yearly Performance Plan', desc: 'Six-month performance plan with freeze allowance and classes.', val: 6, unit: 'Months' as const, price: 6999, join: 0, offPeak: false, cls: true, pt: 1, freeze: true, maxFreeze: 30, maxBen: 1, cat: 'Premium' as const },
    { code: 'ANN-12', name: 'Annual Premium Plan', desc: 'Twelve-month all-branch premium facility access with freeze allowance.', val: 12, unit: 'Months' as const, price: 11999, join: 0, offPeak: false, cls: true, pt: 2, freeze: true, maxFreeze: 45, maxBen: 1, cat: 'Premium' as const },
    { code: 'OPK-01', name: 'Off-Peak Membership', desc: 'Eligible access during 10:00 AM – 4:00 PM off-peak hours.', val: 1, unit: 'Months' as const, price: 999, join: 300, offPeak: true, cls: false, pt: 0, freeze: false, maxFreeze: 0, maxBen: 1, cat: 'Off-Peak' as const },
    { code: 'OPK-03', name: 'Off-Peak Quarterly', desc: 'Three-month off-peak access (10:00 AM – 4:00 PM).', val: 3, unit: 'Months' as const, price: 2699, join: 0, offPeak: true, cls: true, pt: 0, freeze: true, maxFreeze: 10, maxBen: 1, cat: 'Off-Peak' as const },
    { code: 'FAM-12', name: 'Family Membership (Annual)', desc: 'Up to 3 authorized family beneficiaries with shared premium benefits.', val: 12, unit: 'Months' as const, price: 24999, join: 0, offPeak: false, cls: true, pt: 3, freeze: true, maxFreeze: 45, maxBen: 3, cat: 'Family' as const },
    { code: 'CRP-12', name: 'Corporate Wellness Plan', desc: 'Employer-sponsored annual plan with multi-branch eligibility.', val: 12, unit: 'Months' as const, price: 9999, join: 0, offPeak: false, cls: true, pt: 1, freeze: true, maxFreeze: 30, maxBen: 1, cat: 'Corporate' as const },
    { code: 'STU-03', name: 'Student Semester Plan', desc: 'Three-month value fitness plan for eligible students.', val: 3, unit: 'Months' as const, price: 2999, join: 200, offPeak: false, cls: true, pt: 0, freeze: false, maxFreeze: 0, maxBen: 1, cat: 'Standard' as const },
  ];

  const membershipPlans: MembershipPlan[] = planDefs.map((p, i) => ({
    ...base(`PLN-${String(i + 1).padStart(4, '0')}`, branchIds[0], 'Active'),
    code: p.code,
    name: p.name,
    description: p.desc,
    durationValue: p.val,
    durationUnit: p.unit,
    pricePaise: rupeesToPaise(p.price),
    joiningFeePaise: rupeesToPaise(p.join),
    taxRatePercent: 18,
    eligibleBranchIds: p.cat === 'Premium' || p.cat === 'Family' || p.cat === 'Corporate' ? [...branchIds] : [branchIds[0], branchIds[1], branchIds[2], branchIds[3], branchIds[4]],
    accessHours: p.offPeak ? 'Off-Peak (10:00 - 16:00)' : 'All Operating Hours (05:30 - 22:00)',
    isOffPeak: p.offPeak,
    visitLimit: p.visitLimit,
    includesClasses: p.cls,
    includedPtSessions: p.pt,
    freezeAllowed: p.freeze,
    maxFreezeDays: p.maxFreeze,
    maxBeneficiaries: p.maxBen,
    category: p.cat,
  }));

  // 4. Workout Zones (25 — 5 per branch)
  const zoneTypes = [
    { name: 'Cardio Zone', type: 'Cardio Zone', cap: 30 },
    { name: 'Strength Machine Zone', type: 'Strength Machine Zone', cap: 25 },
    { name: 'Free Weights Zone', type: 'Free Weights Zone', cap: 25 },
    { name: 'Functional Training Zone', type: 'Functional Training Zone', cap: 20 },
    { name: 'Group Fitness Studio', type: 'Group Studio', cap: 25 },
  ];
  const workoutZones: WorkoutZone[] = [];
  branches.forEach((b, bi) => {
    zoneTypes.forEach((z, zi) => {
      workoutZones.push({
        ...base(`ZNE-${b.code}-${zi + 1}`, b.id, zi === 4 ? 'In Use' : 'Available'),
        name: `${z.name}`,
        zoneType: z.type,
        capacity: z.cap,
        currentOccupancy: Math.floor(Math.random() * 8) + 2,
        supervisorName: b.managerName,
        openingHours: `${b.openingTime} – ${b.closingTime}`,
        status: zi === 4 && bi === 0 ? 'In Use' : 'Available',
      });
    });
  });

  // 5. Trainers (25)
  const coreTrainers = [
    { name: 'Arjun Kumar', cat: 'Senior Trainer', specs: ['Strength Training', 'General Fitness'] },
    { name: 'Karthik Selvan', cat: 'Strength Training Coach', specs: ['Strength Training', 'Functional Training'] },
    { name: 'Nandhini Raj', cat: 'Group Fitness Instructor', specs: ['Group Fitness', 'Dance Fitness', 'Mobility'] },
    { name: 'Pradeep Anand', cat: 'Personal Trainer', specs: ['Personal Training', 'Functional Training'] },
    { name: 'Divya Mohan', cat: 'Functional Training Coach', specs: ['Functional Training', 'Mobility'] },
    { name: 'Suresh Velu', cat: 'Fitness Trainer', specs: ['General Fitness', 'Strength Training'] },
    { name: 'Harini Raman', cat: 'General Mobility Instructor', specs: ['Mobility', 'Balance', 'Flexibility'] },
  ];
  const trainerCats = ['Personal Trainer', 'Strength Training Coach', 'Functional Training Coach', 'Group Fitness Instructor', 'Fitness Trainer', 'General Mobility Instructor'];
  const trainers: Trainer[] = Array.from({ length: 25 }, (_, i) => {
    const core = coreTrainers[i];
    const tName = core ? core.name : fullName(i + 15);
    return {
      ...base(`TRN-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], i === 22 ? 'On Leave' : 'Active'),
      name: tName,
      employeeRef: `EMP-${String(i + 1).padStart(4, '0')}`,
      category: core ? core.cat : pick(trainerCats, i),
      specializations: core ? core.specs : ['General Fitness', pick(['Strength Training', 'Mobility', 'Functional Training'], i)],
      employmentType: i % 5 === 0 ? 'Freelance' : i % 4 === 0 ? 'Part-Time' : 'Full-Time',
      workingHours: i % 2 === 0 ? '06:00 – 14:00' : '13:00 – 21:00',
      defaultSessionMinutes: 60,
      ptRatePaise: rupeesToPaise(700 + (i % 4) * 150),
      commissionPercent: 20 + (i % 3) * 5,
      assignedMembersCount: 5 + (i % 8),
      rating: Number((4.2 + (i % 8) * 0.1).toFixed(1)),
      status: i === 22 ? 'On Leave' : 'Active',
    };
  });

  // 6. Employees (40)
  const depts = ['Training', 'Sales', 'Reception', 'Operations', 'Maintenance', 'Finance', 'Housekeeping'];
  const desigs = ['Fitness Trainer', 'Membership Executive', 'Receptionist', 'Operations Coordinator', 'Equipment Technician', 'Cashier', 'Cleaning Staff', 'Accountant', 'Gym Manager'];
  const employees: Employee[] = Array.from({ length: 40 }, (_, i) => {
    const isTrainer = i < 25;
    const name = isTrainer ? trainers[i].name : fullName(i + 30);
    return {
      ...base(`EMP-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], i === 22 ? 'On Leave' : 'Active'),
      name,
      department: isTrainer ? 'Training' : pick(depts, i),
      designation: isTrainer ? trainers[i].category : pick(desigs, i),
      employmentType: isTrainer ? trainers[i].employmentType : 'Full-Time',
      phone: maskedPh(i + 50),
      email: emailOf(name, i),
      joiningDate: dStr(-(60 + i * 18)),
      skills: isTrainer ? trainers[i].specializations : ['Customer Service', 'Operations'],
      monthlySalaryPaise: rupeesToPaise(isTrainer ? 26000 + (i % 5) * 3500 : 18000 + (i % 6) * 3000),
      status: i === 22 ? 'On Leave' : 'Active',
    };
  });

  // 7. Members (180)
  const interestsPool = ['General Fitness', 'Strength Training', 'Group Classes', 'Cardio', 'Mobility', 'Functional Training'];
  const referralSources = ['Walk-In', 'Social Media', 'Member Referral', 'Phone', 'Corporate Enquiry', 'Website Reference'];
  const segments = ['Active Regular Member', 'Newly Enrolled', 'Infrequent Visitor', 'Personal Training Customer', 'Group Class Participant', 'Membership Expiring'];
  const members: Member[] = Array.from({ length: 180 }, (_, i) => {
    const name = i === 0 ? 'Aarav Kumar' : fullName(i);
    const bId = branchIds[i % branchIds.length];
    const t = trainers[i % trainers.length];
    return {
      ...base(`MEM-${String(i + 1).padStart(4, '0')}`, bId, i >= 165 ? 'Inactive' : 'Active'),
      fullName: name,
      phone: maskedPh(i),
      email: emailOf(name, i),
      city: branches[i % branchIds.length].city,
      preferredTime: pick(['Morning', 'Afternoon', 'Evening', 'Flexible'] as const, i),
      activityInterests: [pick(interestsPool, i), pick(interestsPool, i + 2)],
      referralSource: pick(referralSources, i),
      assignedTrainerId: i % 3 === 0 ? t.id : undefined,
      joinedDate: dStr(-(15 + (i * 5) % 420)),
      segment: pick(segments, i),
    };
  });

  // 8. Memberships (160)
  const memberships: Membership[] = Array.from({ length: 160 }, (_, i) => {
    const m = members[i];
    const plan = membershipPlans[(i % (membershipPlans.length - 1)) + 1]; // mostly non-day-pass
    let status: Membership['status'] = 'Active';
    let startOffset = -((i * 7) % 120 + 5);
    if (i >= 115 && i < 128) {
      status = 'Expired';
      startOffset = -(plan.durationUnit === 'Years' ? 400 : 180);
    } else if (i >= 128 && i < 140) {
      status = 'Frozen';
    } else if (i >= 140 && i < 148) {
      status = 'Scheduled Activation';
      startOffset = 4 + (i % 6);
    } else if (i >= 148 && i < 154) {
      status = 'Awaiting Payment';
    } else if (i >= 154) {
      status = 'Cancelled';
    }
    const startDate = dStr(startOffset);
    let endDate = computeMembershipEndDate(startDate, plan.durationValue, plan.durationUnit);
    // Ensure expiring soon bucket for dashboard visibility
    if (i >= 95 && i < 115) {
      endDate = dStr(1 + (i - 95)); // expiring in 1-20 days
      status = 'Active';
    }
    return {
      ...base(`MBR-2026-${String(i + 1).padStart(4, '0')}`, m.branchId, status),
      memberId: m.id,
      planId: plan.id,
      planSnapshot: {
        name: plan.name,
        code: plan.code,
        pricePaise: plan.pricePaise,
        durationValue: plan.durationValue,
        durationUnit: plan.durationUnit,
        accessHours: plan.accessHours,
        isOffPeak: plan.isOffPeak,
        includesClasses: plan.includesClasses,
        includedPtSessions: plan.includedPtSessions,
        freezeAllowed: plan.freezeAllowed,
        maxFreezeDays: plan.maxFreezeDays,
        maxBeneficiaries: plan.maxBeneficiaries,
        eligibleBranchIds: plan.eligibleBranchIds,
      },
      startDate,
      endDate,
      originalEndDate: endDate,
      totalFreezeDaysUsed: status === 'Frozen' ? 10 : 0,
      visitLimit: plan.visitLimit,
      visitsUsed: (i * 3) % 28,
      paymentStatus: status === 'Awaiting Payment' ? 'Unpaid' : i % 11 === 0 ? 'Partially Paid' : 'Paid',
      isFamily: plan.category === 'Family' || i < 15,
      beneficiaryNames: i < 15 ? [fullName(i + 10), fullName(i + 25)] : undefined,
      corporateOrg: plan.category === 'Corporate' ? 'Apex Textiles India (Demo)' : undefined,
      assignedExecutive: 'Priya Sundaram',
      renewalCount: i % 4,
      status,
    };
  });

  // 9. Enquiries (100)
  const enqStatuses: Enquiry['status'][] = [
    'New', 'Contacted', 'Trial Scheduled', 'Trial Completed',
    'Membership Discussion', 'Offer Prepared', 'Awaiting Payment', 'Converted', 'Lost',
  ];
  const enquiries: Enquiry[] = Array.from({ length: 100 }, (_, i) => {
    const plan = pick(membershipPlans, i + 1);
    const name = fullName(i + 60);
    return {
      ...base(`ENQ-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], pick(enqStatuses, i)),
      enquiryDate: dStr(-(i % 45)),
      customerName: name,
      phone: maskedPh(i + 200),
      email: emailOf(name, i + 200),
      city: branches[i % branchIds.length].city,
      planInterestId: plan.id,
      planInterestName: plan.name,
      preferredTime: pick(['Morning', 'Afternoon', 'Evening'], i),
      ptInterest: i % 3 === 0,
      trialRequired: i % 2 === 0,
      leadSource: pick(referralSources, i),
      assignedExecutive: pick(['Priya Sundaram', 'Kavya Krishnan', 'Suresh Velu'], i),
      nextFollowUp: dStr((i % 10) - 2),
      estimatedValuePaise: plan.pricePaise,
      priority: pick(['High', 'Medium', 'Low'] as const, i),
      status: pick(enqStatuses, i),
    };
  });

  // 10. Trial Visits (45)
  const trialTypes: TrialVisit['trialType'][] = ['Facility Tour', 'One-Day Gym Trial', 'Group Class Trial', 'Introductory Trainer Session'];
  const trialStatuses: TrialVisit['status'][] = ['Scheduled', 'Checked In', 'Completed', 'Follow-Up Required', 'Converted', 'No-Show'];
  const trialVisits: TrialVisit[] = Array.from({ length: 45 }, (_, i) => ({
    ...base(`TRL-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], pick(trialStatuses, i)),
    enquiryId: enquiries[i]?.id,
    visitorName: enquiries[i]?.customerName || fullName(i + 80),
    phone: maskedPh(i + 300),
    trialType: pick(trialTypes, i),
    scheduledDate: dStr((i % 14) - 6),
    scheduledTime: pick(['07:00', '09:30', '11:00', '17:00', '18:30'], i),
    assignedStaff: pick(['Priya Sundaram', 'Arjun Kumar', 'Karthik Selvan'], i),
    feePaise: i % 3 === 0 ? rupeesToPaise(250) : 0,
    status: pick(trialStatuses, i),
  }));

  // 11. Renewals (65)
  const membershipRenewals: MembershipRenewal[] = Array.from({ length: 65 }, (_, i) => {
    const ms = memberships[(95 + i) % memberships.length];
    const m = members.find((x) => x.id === ms.memberId) || members[0];
    const renStatus: MembershipRenewal['status'] = pick(['Pending', 'Follow-Up', 'Awaiting Payment', 'Renewed', 'Lost'], i);
    return {
      ...base(`REN-2026-${String(i + 1).padStart(4, '0')}`, ms.branchId, renStatus),
      memberId: m.id,
      existingMembershipId: ms.id,
      currentPlanName: ms.planSnapshot.name,
      currentEndDate: ms.endDate,
      proposedPlanId: ms.planId,
      proposedPlanName: ms.planSnapshot.name,
      proposedStartDate: ms.endDate,
      renewalPricePaise: ms.planSnapshot.pricePaise,
      discountPaise: i % 4 === 0 ? rupeesToPaise(500) : 0,
      assignedExecutive: pick(['Priya Sundaram', 'Kavya Krishnan'], i),
      paymentStatus: renStatus === 'Renewed' ? 'Paid' : 'Pending',
      status: renStatus,
    };
  });

  // 12. Freezes (15)
  const membershipFreezes: MembershipFreeze[] = Array.from({ length: 15 }, (_, i) => {
    const ms = memberships[128 + (i % 12)];
    const st: MembershipFreeze['status'] = i < 8 ? 'Active' : i < 12 ? 'Requested' : 'Completed';
    return {
      ...base(`FRZ-2026-${String(i + 1).padStart(4, '0')}`, ms.branchId, st),
      memberId: ms.memberId,
      membershipId: ms.id,
      startDate: dStr(-5),
      endDate: dStr(10),
      days: 15,
      reason: pick(['Travel', 'Personal Schedule', 'Work Assignment', 'Family Commitment'], i),
      approvedBy: st !== 'Requested' ? 'Suresh Velu' : undefined,
      extensionApplied: st === 'Completed',
      status: st,
    };
  });

  // 13. Membership Changes (12)
  const membershipChanges: MembershipChange[] = Array.from({ length: 12 }, (_, i) => {
    const ms = memberships[i + 5];
    const cType = pick(['Upgrade', 'Downgrade', 'Cancellation'] as const, i);
    return {
      ...base(`CHG-2026-${String(i + 1).padStart(4, '0')}`, ms.branchId, i % 2 === 0 ? 'Completed' : 'Requested'),
      memberId: ms.memberId,
      membershipId: ms.id,
      changeType: cType,
      currentPlanName: ms.planSnapshot.name,
      proposedPlanName: cType === 'Upgrade' ? 'Annual Premium Plan' : cType === 'Downgrade' ? 'Monthly Fitness Plan' : undefined,
      effectiveDate: dStr(-(i * 2)),
      adjustmentPaise: cType === 'Upgrade' ? rupeesToPaise(4500) : 0,
      refundEligiblePaise: cType === 'Cancellation' ? rupeesToPaise(1800) : 0,
      reason: cType === 'Upgrade' ? 'Requested multi-branch access' : cType === 'Downgrade' ? 'Schedule change' : 'Relocation',
      approvedBy: i % 2 === 0 ? 'Suresh Velu' : undefined,
      status: i % 2 === 0 ? 'Completed' : 'Requested',
    };
  });

  // 14. Referrals (20)
  const referrals: Referral[] = Array.from({ length: 20 }, (_, i) => ({
    ...base(`REF-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], pick(['Referred', 'Trial', 'Converted', 'Rewarded'], i)),
    referringMemberId: members[i].id,
    referredName: fullName(i + 120),
    referredPhone: maskedPh(i + 500),
    referralDate: dStr(-(i * 3)),
    rewardDescription: '₹500 renewal credit (demo)',
    rewardValuePaise: rupeesToPaise(500),
    rewardStatus: i % 3 === 0 ? 'Issued' : i % 2 === 0 ? 'Eligible' : 'Pending',
    status: pick(['Referred', 'Trial', 'Converted', 'Rewarded'] as const, i),
  }));

  // 15. Lockers (120)
  const lockers: Locker[] = [];
  let lockerIdx = 1;
  branches.forEach((b) => {
    for (let j = 1; j <= b.lockerCount; j++) {
      const occ = j <= 4;
      lockers.push({
        ...base(`LKR-${String(lockerIdx).padStart(4, '0')}`, b.id, occ ? 'Occupied' : j === 5 ? 'Cleaning' : j === 6 ? 'Maintenance' : 'Available'),
        lockerNumber: `${b.code}-${String(j).padStart(2, '0')}`,
        zone: j <= 15 ? 'Locker Zone A' : 'Locker Zone B',
        size: j % 4 === 0 ? 'Large' : 'Standard',
        currentMemberId: occ ? members[(lockerIdx) % 60].id : undefined,
        allocatedAt: occ ? dtStr(0, 7, 30) : undefined,
        depositPaise: rupeesToPaise(500),
        status: occ ? 'Occupied' : j === 5 ? 'Cleaning' : j === 6 ? 'Maintenance' : 'Available',
      });
      lockerIdx++;
    }
  });

  // 16. Member Visits (400 — including 24 currently checked in today!)
  const memberVisits: MemberVisit[] = [];
  for (let i = 0; i < 400; i++) {
    const ms = memberships[i % 115];
    const isCurrentlyOpen = i < 24;
    const dayOffset = isCurrentlyOpen ? 0 : -(1 + (i % 28));
    const hr = isCurrentlyOpen ? Math.max(6, new Date().getHours() - (i % 2)) : 6 + (i % 14);
    const checkIn = dtStr(dayOffset, hr, (i * 7) % 55);
    const checkOut = isCurrentlyOpen ? undefined : dtStr(dayOffset, hr + 1, (i * 7 + 15) % 55);
    memberVisits.push({
      ...base(`VST-2026-${String(i + 1).padStart(4, '0')}`, ms.branchId, isCurrentlyOpen ? 'Checked In' : 'Checked Out'),
      memberId: ms.memberId,
      membershipId: ms.id,
      visitType: i % 10 === 0 ? 'Personal Training Visit' : i % 8 === 0 ? 'Group Class Visit' : 'Regular Gym Visit',
      checkInTime: checkIn,
      checkOutTime: checkOut,
      durationMinutes: isCurrentlyOpen ? undefined : 55 + (i % 35),
      zoneId: workoutZones[(i % 5)].id,
      recordedBy: 'Kavya Krishnan',
      status: isCurrentlyOpen ? 'Checked In' : 'Checked Out',
    });
  }

  // 17. Access Exceptions (8)
  const accessExceptions: AccessException[] = Array.from({ length: 8 }, (_, i) => ({
    ...base(`EXC-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], i % 2 === 0 ? 'Approved' : 'Rejected'),
    memberId: members[120 + i].id,
    exceptionType: pick(['Grace Entry', 'Branch Guest Access', 'Off-Peak Override'], i),
    reason: 'Demonstration exception logged by reception supervisor',
    approvedBy: 'Suresh Velu',
    timestamp: dtStr(-(i % 7), 10 + i, 15),
    status: i % 2 === 0 ? 'Approved' : 'Rejected',
  }));

  // 18. Exercises (50)
  const exerciseList: { name: string; cat: Exercise['category']; grp: string; eq: string }[] = [
    { name: 'Treadmill Walking', cat: 'Cardiovascular Activities', grp: 'Cardio / Full Body', eq: 'Treadmill' },
    { name: 'Stationary Cycling', cat: 'Cardiovascular Activities', grp: 'Lower Body / Cardio', eq: 'Stationary Cycle' },
    { name: 'Elliptical Stride', cat: 'Cardiovascular Activities', grp: 'Full Body / Cardio', eq: 'Elliptical' },
    { name: 'Rowing Machine Session', cat: 'Cardiovascular Activities', grp: 'Back / Cardio', eq: 'Rowing Machine' },
    { name: 'Seated Row', cat: 'Resistance Training', grp: 'Upper Back', eq: 'Seated Row Machine' },
    { name: 'Lat Pulldown', cat: 'Resistance Training', grp: 'Back', eq: 'Lat Pulldown Machine' },
    { name: 'Chest Press Machine', cat: 'Resistance Training', grp: 'Chest', eq: 'Chest Press Machine' },
    { name: 'Leg Press', cat: 'Resistance Training', grp: 'Lower Body', eq: 'Leg Press Machine' },
    { name: 'Cable Row', cat: 'Resistance Training', grp: 'Back', eq: 'Cable Machine' },
    { name: 'Dumbbell Curl', cat: 'Resistance Training', grp: 'Arms', eq: 'Dumbbells' },
    { name: 'Bodyweight Squat', cat: 'Bodyweight Movements', grp: 'Lower Body', eq: 'None' },
    { name: 'Glute Bridge', cat: 'Bodyweight Movements', grp: 'Lower Body / Core', eq: 'Exercise Mat' },
    { name: 'Bird Dog', cat: 'Balance Activities', grp: 'Core / Back', eq: 'Exercise Mat' },
    { name: 'General Shoulder Mobility', cat: 'General Mobility', grp: 'Shoulders', eq: 'Resistance Band' },
    { name: 'Supported Balance Exercise', cat: 'Balance Activities', grp: 'Core / Lower Body', eq: 'Stable Support' },
    { name: 'Incline Push-Up', cat: 'Bodyweight Movements', grp: 'Chest / Arms', eq: 'Adjustable Bench' },
    { name: 'Goblet Squat', cat: 'Functional Training', grp: 'Lower Body', eq: 'Kettlebell' },
    { name: 'Band Pull-Apart', cat: 'General Mobility', grp: 'Upper Back', eq: 'Resistance Band' },
    { name: 'Standing Calf Raise', cat: 'Bodyweight Movements', grp: 'Calves', eq: 'None' },
    { name: 'Thoracic Rotation', cat: 'Flexibility Activities', grp: 'Upper Back', eq: 'Exercise Mat' },
  ];
  const exercises: Exercise[] = Array.from({ length: 50 }, (_, i) => {
    const baseEx = exerciseList[i % exerciseList.length];
    return {
      ...base(`EXR-${String(i + 1).padStart(4, '0')}`, branchIds[0], 'Active'),
      name: i < exerciseList.length ? baseEx.name : `${baseEx.name} – Variation ${Math.floor(i / exerciseList.length) + 1}`,
      category: baseEx.cat,
      muscleGroup: baseEx.grp,
      equipment: baseEx.eq,
      experienceLevel: pick(['General / Beginner-Friendly', 'Intermediate', 'All Levels'] as const, i),
      notes: 'Conservative demonstration reference entry subject to qualified trainer review.',
      status: 'Active',
    };
  });

  // 19. Workout Templates (15)
  const tplCategories = ['General Full-Body Session', 'Upper-Body Session', 'Lower-Body Session', 'General Cardio Session', 'Mobility Session'];
  const workoutTemplates: WorkoutTemplate[] = Array.from({ length: 15 }, (_, i) => ({
    ...base(`WKT-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], 'Active'),
    name: `${pick(tplCategories, i)} #${i + 1}`,
    category: pick(tplCategories, i),
    description: 'Neutral demonstration workout template organized for trainer review.',
    trainerId: trainers[i % trainers.length].id,
    items: [0, 1, 2, 3].map((k) => ({
      exerciseId: exercises[(i + k * 3) % exercises.length].id,
      exerciseName: exercises[(i + k * 3) % exercises.length].name,
      sets: 2 + (k % 2),
      reps: k % 2 === 0 ? '10–12' : '8–10',
      restSeconds: 60,
    })),
    status: 'Active',
  }));

  // 20. Member Workout Plans (40)
  const memberWorkoutPlans: MemberWorkoutPlan[] = Array.from({ length: 40 }, (_, i) => {
    const tpl = workoutTemplates[i % workoutTemplates.length];
    return {
      ...base(`MWP-2026-${String(i + 1).padStart(4, '0')}`, members[i].branchId, pick(['Active', 'Assigned', 'Completed', 'Under Review'], i)),
      memberId: members[i].id,
      trainerId: trainers[i % trainers.length].id,
      title: tpl.name,
      templateId: tpl.id,
      goalCategory: pick(['Improve Activity Consistency', 'Develop Mobility', 'Build General Strength Skills', 'Maintain a Regular Routine'], i),
      startDate: dStr(-(i % 20)),
      reviewDate: dStr(20 + (i % 15)),
      items: tpl.items,
      status: pick(['Active', 'Assigned', 'Completed', 'Under Review'] as const, i),
    };
  });

  // 21. Workout Logs (150)
  const workoutLogs: WorkoutLog[] = Array.from({ length: 150 }, (_, i) => ({
    ...base(`WLG-2026-${String(i + 1).padStart(4, '0')}`, members[i % 40].branchId, pick(['Completed', 'Completed', 'Partially Completed', 'Planned'], i)),
    memberId: members[i % 40].id,
    workoutPlanId: memberWorkoutPlans[i % memberWorkoutPlans.length].id,
    trainerId: trainers[i % trainers.length].id,
    logDate: dStr(-(i % 30)),
    exerciseName: exercises[i % exercises.length].name,
    setsCompleted: 2 + (i % 2),
    repsCompleted: pick(['10', '12', '8', '15 min'], i),
    durationMinutes: 10 + (i % 20),
    notes: 'Demo log entry.',
    status: pick(['Completed', 'Completed', 'Partially Completed', 'Planned'] as const, i),
  }));

  // 22. Fitness Goals (30)
  const fitnessGoals: FitnessGoal[] = Array.from({ length: 30 }, (_, i) => ({
    ...base(`GOL-2026-${String(i + 1).padStart(4, '0')}`, members[i].branchId, i % 5 === 0 ? 'Achieved' : 'Active'),
    memberId: members[i].id,
    trainerId: trainers[i % trainers.length].id,
    category: pick(['Improve Activity Consistency', 'Participate in Group Classes', 'Develop Mobility', 'Increase Confidence in Movement'], i),
    title: pick(['Attend 3 sessions per week', 'Join 2 mobility classes this month', 'Complete 8 guided sessions', 'Maintain consistent morning routine'], i),
    description: 'Respectful, participation-focused fictional activity goal.',
    startDate: dStr(-21),
    reviewDate: dStr(21),
    progressPercent: i % 5 === 0 ? 100 : 30 + (i * 7) % 60,
    status: i % 5 === 0 ? 'Achieved' : 'Active',
  }));

  // 23. Progress Records (20)
  const progressRecords: ProgressRecord[] = Array.from({ length: 20 }, (_, i) => ({
    ...base(`PRG-2026-${String(i + 1).padStart(4, '0')}`, members[i].branchId, 'Active'),
    memberId: members[i].id,
    recordDate: dStr(-(i * 3)),
    metricLabel: pick(['Weekly Visits Completed', 'Sessions Attended', 'Mobility Check-In', 'Group Class Attendance'], i),
    metricValue: pick(['4 visits', '6 sessions', 'Comfortable range noted', '3 classes'], i),
    notes: 'Fictional voluntary participation record.',
    isFictional: true,
  }));

  // 24. Challenges (5)
  const fitnessChallenges: FitnessChallenge[] = [
    { ...base('CHL-0001', branchIds[0], 'Active'), name: 'Four-Week Movement Consistency Challenge', description: 'Check in for 3 activity visits each week for four consecutive weeks.', startDate: dStr(-10), endDate: dStr(18), completionCriteria: '12 gym or class visits', participantCount: 42, maxParticipants: 60, reward: 'Digital Badge & Branded Towel (demo)', status: 'Active' },
    { ...base('CHL-0002', branchIds[1], 'Active'), name: 'Group Class Participation Challenge', description: 'Explore 5 different group fitness classes this month.', startDate: dStr(-7), endDate: dStr(23), completionCriteria: '5 class check-ins', participantCount: 28, maxParticipants: 40, reward: 'Complimentary Guest Day Pass (demo)', status: 'Active' },
    { ...base('CHL-0003', branchIds[2], 'Active'), name: 'Mobility Session Participation', description: 'Complete 6 guided mobility or stretching sessions.', startDate: dStr(-5), endDate: dStr(25), completionCriteria: '6 mobility sessions', participantCount: 19, maxParticipants: 30, reward: '₹250 Retail Credit (demo)', status: 'Active' },
    { ...base('CHL-0004', branchIds[3], 'Upcoming'), name: 'Learn a New Exercise Challenge', description: 'Work with a trainer to explore 4 new equipment stations.', startDate: dStr(5), endDate: dStr(35), completionCriteria: '4 trainer-guided orientations', participantCount: 12, maxParticipants: 25, reward: 'Water Bottle (demo)', status: 'Upcoming' },
    { ...base('CHL-0005', branchIds[4], 'Completed'), name: 'Spring Gym Visit Consistency Challenge', description: 'Voluntary attendance consistency celebration.', startDate: dStr(-45), endDate: dStr(-15), completionCriteria: '10 visits in 30 days', participantCount: 50, maxParticipants: 50, reward: 'Recognition Certificate (demo)', status: 'Completed' },
  ];

  // 25. PT Packages (10)
  const ptPkgDefs = [
    { name: 'Single PT Session', count: 1, price: 800, days: 30 },
    { name: 'Five PT Sessions', count: 5, price: 3500, days: 60 },
    { name: 'Ten PT Sessions', count: 10, price: 6500, days: 90 },
    { name: 'Twenty PT Sessions', count: 20, price: 12000, days: 180 },
    { name: 'Strength Foundation (8 Sessions)', count: 8, price: 5400, days: 90 },
    { name: 'Mobility Focus (6 Sessions)', count: 6, price: 4200, days: 60 },
    { name: 'Functional Circuit (12 Sessions)', count: 12, price: 7800, days: 120 },
    { name: 'Partner Duo PT (10 Sessions)', count: 10, price: 9500, days: 90 },
    { name: 'Starter Orientation (3 Sessions)', count: 3, price: 2100, days: 45 },
    { name: 'Executive Flex (15 Sessions)', count: 15, price: 9900, days: 150 },
  ];
  const ptPackages: PtPackage[] = ptPkgDefs.map((p, i) => ({
    ...base(`PTP-${String(i + 1).padStart(4, '0')}`, branchIds[0], 'Active'),
    name: p.name,
    sessionCount: p.count,
    sessionDurationMinutes: 60,
    pricePaise: rupeesToPaise(p.price),
    validityDays: p.days,
    eligibleBranchIds: [...branchIds],
    commissionPercent: 25,
    description: `Prepaid demonstration package of ${p.count} one-on-one session(s).`,
    status: 'Active',
  }));

  // 26. Purchased PT Packages (60) + Credit Transactions (180)
  const memberPtPackages: MemberPtPackage[] = [];
  const ptCreditTransactions: PtCreditTransaction[] = [];
  for (let i = 0; i < 60; i++) {
    const pkg = ptPackages[i % ptPackages.length];
    const m = members[i % 90];
    const t = trainers[i % trainers.length];
    const completed = Math.min(pkg.sessionCount, Math.floor(pkg.sessionCount * 0.4));
    const reserved = Math.min(pkg.sessionCount - completed, i % 2);
    const available = Math.max(0, pkg.sessionCount - completed - reserved);
    const mp: MemberPtPackage = {
      ...base(`MPK-2026-${String(i + 1).padStart(4, '0')}`, m.branchId, available === 0 && reserved === 0 ? 'Exhausted' : 'Active'),
      memberId: m.id,
      trainerId: t.id,
      packageId: pkg.id,
      packageName: pkg.name,
      purchaseDate: dStr(-(i % 40)),
      expiryDate: dStr(pkg.validityDays - (i % 40)),
      initialSessions: pkg.sessionCount,
      reservedSessions: reserved,
      completedSessions: completed,
      availableSessions: available,
      pricePaise: pkg.pricePaise,
      status: available === 0 && reserved === 0 ? 'Exhausted' : 'Active',
    };
    memberPtPackages.push(mp);

    ptCreditTransactions.push({
      ...base(`PTC-2026-${String(ptCreditTransactions.length + 1).padStart(4, '0')}`, m.branchId, 'Active'),
      memberId: m.id,
      memberPtPackageId: mp.id,
      trainerId: t.id,
      type: 'Session Issued',
      quantity: pkg.sessionCount,
      transactionDate: mp.purchaseDate,
      notes: `Package purchase: ${pkg.name}`,
    });
    if (completed > 0) {
      ptCreditTransactions.push({
        ...base(`PTC-2026-${String(ptCreditTransactions.length + 1).padStart(4, '0')}`, m.branchId, 'Active'),
        memberId: m.id,
        memberPtPackageId: mp.id,
        trainerId: t.id,
        type: 'Session Completed',
        quantity: -completed,
        transactionDate: dStr(-2),
        notes: 'Historical completed session redemptions',
      });
    }
    if (reserved > 0) {
      ptCreditTransactions.push({
        ...base(`PTC-2026-${String(ptCreditTransactions.length + 1).padStart(4, '0')}`, m.branchId, 'Active'),
        memberId: m.id,
        memberPtPackageId: mp.id,
        trainerId: t.id,
        type: 'Session Reserved',
        quantity: -reserved,
        transactionDate: dStr(0),
        notes: 'Upcoming scheduled session reservation',
      });
    }
  }

  // 27. PT Sessions (150 — non-conflicting slots)
  const ptSessions: PtSession[] = Array.from({ length: 150 }, (_, i) => {
    const mp = memberPtPackages[i % memberPtPackages.length];
    const dayOffset = i < 15 ? 0 : i < 75 ? (i % 10) + 1 : -((i % 20) + 1);
    const startH = 6 + ((i * 2) % 14);
    const st: PtSession['status'] = dayOffset < 0 ? 'Completed' : i < 6 ? 'Confirmed' : i < 15 ? 'In Progress' : 'Confirmed';
    return {
      ...base(`PTS-2026-${String(i + 1).padStart(4, '0')}`, mp.branchId, st),
      memberId: mp.memberId,
      trainerId: mp.trainerId,
      memberPtPackageId: mp.id,
      zoneId: workoutZones[i % 5].id,
      sessionDate: dStr(dayOffset),
      startTime: `${String(startH).padStart(2, '0')}:00`,
      endTime: `${String(startH + 1).padStart(2, '0')}:00`,
      durationMinutes: 60,
      category: pick(['General Strength', 'Functional Training', 'Mobility & Core', 'Orientation'], i),
      status: st,
    };
  });

  // 28. Group Fitness Classes (12) & Occurrences (60)
  const classDefs = [
    { name: 'General Strength Circuit', cat: 'Strength', lvl: 'All Levels', dur: 45, cap: 20, drop: 300 },
    { name: 'Functional Fitness', cat: 'Functional', lvl: 'All Levels', dur: 45, cap: 18, drop: 300 },
    { name: 'Group Mobility', cat: 'Mobility', lvl: 'Beginner-Friendly', dur: 45, cap: 25, drop: 250 },
    { name: 'Indoor Cycling', cat: 'Cardio', lvl: 'All Levels', dur: 45, cap: 16, drop: 350 },
    { name: 'Dance Fitness', cat: 'Cardio', lvl: 'All Levels', dur: 60, cap: 25, drop: 300 },
    { name: 'Yoga-Inspired Mobility', cat: 'Mobility', lvl: 'All Levels', dur: 60, cap: 24, drop: 250 },
    { name: 'Low-Impact Cardio', cat: 'Cardio', lvl: 'Beginner-Friendly', dur: 45, cap: 22, drop: 250 },
    { name: 'General Conditioning', cat: 'Conditioning', lvl: 'Intermediate', dur: 45, cap: 18, drop: 300 },
    { name: 'Beginner Fitness Orientation', cat: 'Orientation', lvl: 'Beginner-Friendly', dur: 45, cap: 15, drop: 0 },
    { name: 'Core & Stability', cat: 'Functional', lvl: 'All Levels', dur: 30, cap: 20, drop: 200 },
    { name: 'Active Recovery Stretch', cat: 'Mobility', lvl: 'All Levels', dur: 30, cap: 25, drop: 200 },
    { name: 'Morning Energizer Flow', cat: 'Cardio', lvl: 'All Levels', dur: 45, cap: 20, drop: 250 },
  ];
  const fitnessClasses: FitnessClass[] = classDefs.map((c, i) => ({
    ...base(`CLS-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], 'Active'),
    name: c.name,
    category: c.cat,
    description: `Neutral group class focused on ${c.cat.toLowerCase()} participation.`,
    level: c.lvl,
    durationMinutes: c.dur,
    maxCapacity: c.cap,
    dropInPricePaise: rupeesToPaise(c.drop),
    defaultInstructorId: trainers[i % trainers.length].id,
    requiredStudio: 'Group Fitness Studio',
    status: 'Active',
  }));

  const classOccurrences: ClassOccurrence[] = Array.from({ length: 60 }, (_, i) => {
    const fc = fitnessClasses[i % fitnessClasses.length];
    const dayOff = i < 12 ? 0 : i < 42 ? (i % 14) + 1 : -((i % 14) + 1);
    const reserved = i % 5 === 0 ? fc.maxCapacity : Math.min(fc.maxCapacity, 6 + (i % 11));
    const wl = i % 5 === 0 ? 3 : 0;
    const st: ClassOccurrence['status'] = dayOff < 0 ? 'Completed' : 'Scheduled';
    return {
      ...base(`OCC-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], st),
      classId: fc.id,
      className: fc.name,
      category: fc.category,
      instructorId: fc.defaultInstructorId || trainers[0].id,
      studio: fc.requiredStudio,
      sessionDate: dStr(dayOff),
      startTime: pick(['06:30', '08:00', '10:30', '17:30', '19:00'], i),
      durationMinutes: fc.durationMinutes,
      capacity: fc.maxCapacity,
      reservedCount: reserved,
      waitlistCount: wl,
      attendedCount: st === 'Completed' ? Math.max(4, reserved - 2) : 0,
      status: st,
    };
  });

  // 29. Class Reservations (225 — incl 25 waitlisted)
  const classReservations: ClassReservation[] = Array.from({ length: 225 }, (_, i) => {
    const occ = classOccurrences[i % classOccurrences.length];
    const isWl = i >= 200;
    const st: ClassReservation['status'] = isWl ? 'Waitlisted' : occ.status === 'Completed' ? 'Attended' : 'Confirmed';
    return {
      ...base(`CRS-2026-${String(i + 1).padStart(4, '0')}`, occ.branchId, st),
      occurrenceId: occ.id,
      className: occ.className,
      memberId: members[i % members.length].id,
      sessionDate: occ.sessionDate,
      startTime: occ.startTime,
      reservationDate: dStr(-2),
      queuePosition: isWl ? (i - 199) : undefined,
      status: st,
    };
  });

  // 30. Equipment (100) & Maintenance (25)
  const eqCatalog: { name: string; cat: Equipment['category']; brand: string; cost: number }[] = [
    { name: 'Commercial Treadmill', cat: 'Cardio', brand: 'ProRun Demo', cost: 145000 },
    { name: 'Stationary Upright Cycle', cat: 'Cardio', brand: 'VeloFit Demo', cost: 52000 },
    { name: 'Elliptical Cross Trainer', cat: 'Cardio', brand: 'ProRun Demo', cost: 98000 },
    { name: 'Rowing Ergometer', cat: 'Cardio', brand: 'HydroRow Demo', cost: 82000 },
    { name: 'Chest Press Machine', cat: 'Strength', brand: 'IronWorks Demo', cost: 115000 },
    { name: 'Lat Pulldown Station', cat: 'Strength', brand: 'IronWorks Demo', cost: 96000 },
    { name: 'Seated Row Machine', cat: 'Strength', brand: 'IronWorks Demo', cost: 92000 },
    { name: 'Leg Press 45-Degree', cat: 'Strength', brand: 'IronWorks Demo', cost: 160000 },
    { name: 'Adjustable Dumbbell Rack', cat: 'Free Weights', brand: 'SteelGrip Demo', cost: 68000 },
    { name: 'Olympic Barbell Set', cat: 'Free Weights', brand: 'SteelGrip Demo', cost: 42000 },
    { name: 'Kettlebell Set (8–24kg)', cat: 'Functional', brand: 'MoveCore Demo', cost: 24000 },
    { name: 'Exercise Mat Bundle', cat: 'Functional', brand: 'MoveCore Demo', cost: 8500 },
  ];
  const equipment: Equipment[] = Array.from({ length: 100 }, (_, i) => {
    const def = eqCatalog[i % eqCatalog.length];
    const bId = branchIds[i % branchIds.length];
    const zone = workoutZones.find((z) => z.branchId === bId) || workoutZones[0];
    const st: Equipment['status'] = i >= 92 ? 'Out of Service' : i >= 85 ? 'Maintenance' : i % 3 === 0 ? 'In Use' : 'Available';
    return {
      ...base(`EQP-${String(i + 1).padStart(4, '0')}`, bId, st),
      name: `${def.name} #${Math.floor(i / eqCatalog.length) + 1}`,
      category: def.cat,
      brand: def.brand,
      model: `LEO-${def.cat.slice(0, 3).toUpperCase()}-${100 + (i % 9)}`,
      assetTag: `TAG-${String(i + 1001)}`,
      zoneId: zone.id,
      trackingType: def.cat === 'Functional' ? 'Quantity' : 'Serialized',
      quantity: def.cat === 'Functional' ? 10 : 1,
      serviceableQuantity: st === 'Out of Service' ? 0 : def.cat === 'Functional' ? 10 : 1,
      purchaseDate: dStr(-(90 + (i * 15) % 600)),
      purchaseCostPaise: rupeesToPaise(def.cost),
      condition: st === 'Out of Service' ? 'Needs Service' : st === 'Maintenance' ? 'Fair' : 'Good',
      lastInspection: dStr(-(i % 30)),
      nextMaintenance: dStr(15 + (i % 45)),
      status: st,
    };
  });

  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 25 }, (_, i) => {
    const eq = equipment[80 + (i % 20)];
    const st: MaintenanceRecord['status'] = i < 6 ? 'In Progress' : i < 12 ? 'Scheduled' : i < 16 ? 'Reported' : 'Completed';
    return {
      ...base(`MNT-2026-${String(i + 1).padStart(4, '0')}`, eq.branchId, st),
      equipmentId: eq.id,
      equipmentName: eq.name,
      maintenanceType: pick(['Preventive', 'Corrective', 'Inspection'] as const, i),
      issue: pick(['Belt tension calibration', 'Cable wear inspection', 'Routine quarterly lubrication', 'Console display check'], i),
      reportedDate: dStr(-(i % 15)),
      scheduledDate: dStr(st === 'Completed' ? -3 : (i % 10)),
      priority: pick(['High', 'Medium', 'Low', 'Critical'] as const, i),
      technician: 'Manoj Sekar',
      estimatedCostPaise: rupeesToPaise(1500 + (i % 5) * 800),
      actualCostPaise: st === 'Completed' ? rupeesToPaise(1800 + (i % 4) * 700) : 0,
      status: st,
    };
  });

  // 31. Cleaning Tasks (20)
  const cleaningTasks: CleaningTask[] = Array.from({ length: 20 }, (_, i) => {
    const z = workoutZones[i % workoutZones.length];
    return {
      ...base(`CLN-2026-${String(i + 1).padStart(4, '0')}`, z.branchId, pick(['Scheduled', 'In Progress', 'Completed', 'Assigned'], i)),
      zoneId: z.id,
      zoneName: z.name,
      category: pick(['Cardio Equipment Cleaning', 'Free Weights Organization', 'Group Studio Cleaning', 'Locker Room Cleaning'], i),
      assignedTo: 'Operations Team',
      scheduledDate: dStr(i < 10 ? 0 : -1),
      dueTime: pick(['09:00', '13:00', '17:00', '21:30'], i),
      priority: i % 4 === 0 ? 'High' : 'Normal',
      status: pick(['Scheduled', 'In Progress', 'Completed', 'Assigned'] as const, i),
    };
  });

  // 32. Staff Shifts (150), Leave (25), Attendance (200), Commissions (120), Staff Payments (35)
  const employeeShifts: EmployeeShift[] = Array.from({ length: 150 }, (_, i) => {
    const emp = employees[i % employees.length];
    return {
      ...base(`SHF-2026-${String(i + 1).padStart(4, '0')}`, emp.branchId, 'Scheduled'),
      employeeId: emp.id,
      employeeName: emp.name,
      shiftDate: dStr((i % 10) - 3),
      startTime: i % 2 === 0 ? '06:00' : '13:00',
      endTime: i % 2 === 0 ? '14:00' : '21:00',
      breakMinutes: 45,
      duty: emp.designation,
      status: 'Scheduled',
    };
  });

  const employeeLeave: EmployeeLeave[] = Array.from({ length: 25 }, (_, i) => {
    const emp = employees[i % employees.length];
    const st: EmployeeLeave['status'] = pick(['Pending', 'Approved', 'Rejected'], i);
    return {
      ...base(`LVE-2026-${String(i + 1).padStart(4, '0')}`, emp.branchId, st),
      employeeId: emp.id,
      employeeName: emp.name,
      leaveType: pick(['Casual', 'Paid', 'Personal'] as const, i),
      startDate: dStr((i % 14) - 4),
      endDate: dStr((i % 14) - 2),
      reason: 'Personal / family commitment',
      approvedBy: st === 'Approved' ? 'Suresh Velu' : undefined,
      status: st,
    };
  });

  const staffAttendance: StaffAttendance[] = Array.from({ length: 200 }, (_, i) => {
    const emp = employees[i % employees.length];
    const st: StaffAttendance['status'] = i % 15 === 0 ? 'Late' : i % 22 === 0 ? 'Absent' : 'Present';
    return {
      ...base(`SAT-2026-${String(i + 1).padStart(4, '0')}`, emp.branchId, st),
      employeeId: emp.id,
      employeeName: emp.name,
      attendanceDate: dStr(-(i % 10)),
      checkIn: st === 'Absent' ? undefined : st === 'Late' ? '06:25' : '05:58',
      checkOut: st === 'Absent' ? undefined : '14:02',
      breakMinutes: 45,
      workingHours: st === 'Absent' ? 0 : 7.3,
      status: st,
    };
  });

  const commissionRecords: CommissionRecord[] = Array.from({ length: 120 }, (_, i) => {
    const emp = employees[i % 25];
    const baseAmt = rupeesToPaise(pick([1499, 3999, 6500, 11999], i));
    const rate = 10 + (i % 3) * 5;
    return {
      ...base(`COM-2026-${String(i + 1).padStart(4, '0')}`, emp.branchId, pick(['Pending', 'Approved', 'Paid Recorded'], i)),
      employeeId: emp.id,
      employeeName: emp.name,
      sourceType: pick(['Membership Enrollment', 'Membership Renewal', 'PT Package Sale', 'PT Session Completed'] as const, i),
      sourceRefNo: `INV-2026-${String((i % 120) + 1).padStart(4, '0')}`,
      baseAmountPaise: baseAmt,
      ratePercent: rate,
      commissionPaise: Math.round((baseAmt * rate) / 100),
      earnedDate: dStr(-(i % 30)),
      status: pick(['Pending', 'Approved', 'Paid Recorded'] as const, i),
    };
  });

  const staffPayments: StaffPayment[] = Array.from({ length: 35 }, (_, i) => {
    const emp = employees[i];
    const comm = rupeesToPaise(1500 + (i % 5) * 800);
    const allow = rupeesToPaise(1000);
    return {
      ...base(`STP-2026-${String(i + 1).padStart(4, '0')}`, emp.branchId, i < 20 ? 'Paid Recorded' : i < 28 ? 'Approved' : 'Pending Approval'),
      employeeId: emp.id,
      employeeName: emp.name,
      period: format(subDays(new Date(), 30), 'MMM yyyy'),
      basePayPaise: emp.monthlySalaryPaise,
      commissionPaise: comm,
      allowancesPaise: allow,
      totalPayablePaise: emp.monthlySalaryPaise + comm + allow,
      paymentDate: i < 20 ? dStr(-5) : undefined,
      paymentMethod: i < 20 ? 'Bank Transfer Recorded' : undefined,
      status: i < 20 ? 'Paid Recorded' : i < 28 ? 'Approved' : 'Pending Approval',
    };
  });

  // 33. Suppliers (20), Products (80), Batches (40), Purchase Orders (30), Stock Transfers (12)
  const suppliers: Supplier[] = Array.from({ length: 20 }, (_, i) => ({
    ...base(`SUP-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], 'Active'),
    name: `${pick(['PrimeFit', 'Atlas', 'Kovai', 'Southern', 'Apex', 'CoreGear'], i)} Supplies ${i + 1} (Demo)`,
    categories: [pick(['Retail Goods', 'Gym Equipment', 'Cleaning Consumables', 'Accessories'], i)],
    contactPerson: fullName(i + 150),
    phone: maskedPh(i + 700),
    email: `supplier${i + 1}@example.com`,
    city: pick(['Coimbatore', 'Erode', 'Chennai', 'Salem', 'Tiruppur'], i),
    paymentTerms: pick(['Net 15', 'Net 30', 'Immediate'], i),
    status: 'Active',
  }));

  const prodDefs = [
    { name: 'LEO Insulated Water Bottle (750ml)', cat: 'Water Bottles', cost: 180, price: 399, cons: false },
    { name: 'Microfiber Gym Towel', cat: 'Gym Towels', cost: 120, price: 299, cons: false },
    { name: 'Shaker Bottle (600ml)', cat: 'Shaker Bottles', cost: 95, price: 249, cons: false },
    { name: 'Resistance Band Set', cat: 'Resistance Bands', cost: 260, price: 599, cons: false },
    { name: 'Lifting Straps (Pair)', cat: 'Lifting Straps', cost: 150, price: 349, cons: false },
    { name: 'Training Gloves', cat: 'Training Gloves', cost: 220, price: 499, cons: false },
    { name: 'LEO Duffle Gym Bag', cat: 'Gym Bags', cost: 450, price: 999, cons: false },
    { name: 'Electrolyte Hydration Bottle', cat: 'General Packaged Beverages', cost: 35, price: 60, cons: false },
    { name: 'Surface Disinfectant Spray (5L)', cat: 'Cleaning Consumables', cost: 320, price: 0, cons: true },
    { name: 'Paper Towel Roll Pack', cat: 'Cleaning Consumables', cost: 210, price: 0, cons: true },
  ];
  const products: Product[] = Array.from({ length: 80 }, (_, i) => {
    const def = prodDefs[i % prodDefs.length];
    const qty = i % 9 === 0 ? 4 : i % 17 === 0 ? 0 : 18 + (i % 40);
    const min = 10;
    const st: Product['status'] = qty === 0 ? 'Out of Stock' : qty <= min ? 'Low Stock' : 'Active';
    return {
      ...base(`PRD-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], st),
      sku: `SKU-${String(1000 + i)}`,
      name: `${def.name} ${i >= 10 ? `#${Math.floor(i / 10) + 1}` : ''}`.trim(),
      category: def.cat,
      brand: 'LEO Essentials (Demo)',
      purchaseCostPaise: rupeesToPaise(def.cost),
      retailPricePaise: rupeesToPaise(def.price),
      stockQty: qty,
      minStockQty: min,
      unit: def.cons ? 'Pack' : 'Unit',
      isConsumable: def.cons,
      batchTracked: def.cat === 'General Packaged Beverages' || def.cons,
      nearestExpiry: def.cat === 'General Packaged Beverages' ? dStr((i % 90) - 5) : undefined,
      status: st,
    };
  });

  const productBatches: ProductBatch[] = Array.from({ length: 40 }, (_, i) => {
    const p = products[i % products.length];
    const expOff = i % 7 === 0 ? -4 : i % 4 === 0 ? 12 : 95;
    const st: ProductBatch['status'] = expOff < 0 ? 'Expired' : expOff <= 20 ? 'Near Expiry' : 'Active';
    return {
      ...base(`BTH-${String(i + 1).padStart(4, '0')}`, p.branchId, st),
      productId: p.id,
      productName: p.name,
      batchNumber: `LOT-2026-${String(i + 101)}`,
      supplierName: suppliers[i % suppliers.length].name,
      receiptDate: dStr(-40),
      expiryDate: dStr(expOff),
      receivedQty: 50,
      remainingQty: 15 + (i % 30),
      unitCostPaise: p.purchaseCostPaise,
      status: st,
    };
  });

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 30 }, (_, i) => {
    const sup = suppliers[i % suppliers.length];
    const p = products[i % products.length];
    const qty = 20 + (i % 30);
    const st: PurchaseOrder['status'] = pick(['Draft', 'Pending Approval', 'Approved', 'Ordered Manually', 'Partially Received', 'Received'], i);
    return {
      ...base(`PO-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], st),
      supplierId: sup.id,
      supplierName: sup.name,
      orderDate: dStr(-(i % 25)),
      expectedDate: dStr(7 - (i % 10)),
      items: [{ productName: p.name, productId: p.id, qty, receivedQty: st === 'Received' ? qty : st === 'Partially Received' ? Math.floor(qty / 2) : 0, unitCostPaise: p.purchaseCostPaise }],
      totalPaise: qty * p.purchaseCostPaise,
      status: st,
    };
  });

  const stockTransfers: StockTransfer[] = Array.from({ length: 12 }, (_, i) => ({
    ...base(`TRF-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], pick(['Draft', 'Dispatched', 'Received'], i)),
    sourceBranchId: branchIds[i % branchIds.length],
    destinationBranchId: branchIds[(i + 1) % branchIds.length],
    productId: products[i].id,
    productName: products[i].name,
    qty: 5 + (i % 8),
    transferDate: dStr(-(i % 10)),
    status: pick(['Draft', 'Dispatched', 'Received'] as const, i),
  }));

  // 34. Invoices (200) & Customer Payments (180)
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  for (let i = 0; i < 200; i++) {
    const m = members[i % members.length];
    const isPt = i % 4 === 1;
    const isRetail = i % 6 === 5;
    const invType: Invoice['invoiceType'] = isPt ? 'PT Package Purchase' : isRetail ? 'Retail Product Sale' : i % 3 === 0 ? 'Membership Renewal' : 'Membership Purchase';
    const unitAmt = isPt ? ptPackages[i % ptPackages.length].pricePaise : isRetail ? rupeesToPaise(899) : membershipPlans[(i % 8) + 1].pricePaise;
    const disc = i % 7 === 0 ? rupeesToPaise(300) : 0;
    const tax = Math.round(((unitAmt - disc) * 18) / 100);
    const total = unitAmt - disc + tax;
    const isPaid = i < 165;
    const isPartial = i >= 165 && i < 185;
    const paid = isPaid ? total : isPartial ? Math.round(total * 0.5) : 0;
    const st: Invoice['status'] = isPaid ? 'Paid' : isPartial ? 'Partially Paid' : i >= 192 ? 'Overdue' : 'Issued';

    const inv: Invoice = {
      ...base(`INV-2026-${String(i + 1).padStart(4, '0')}`, m.branchId, st),
      memberId: m.id,
      customerName: m.fullName,
      invoiceType: invType,
      issueDate: dStr(-(i % 60)),
      dueDate: dStr(15 - (i % 30)),
      items: [{
        description: isPt ? ptPackages[i % ptPackages.length].name : isRetail ? 'Retail Essentials Bundle' : membershipPlans[(i % 8) + 1].name,
        itemType: isPt ? 'PT Package' : isRetail ? 'Retail' : 'Membership',
        quantity: 1,
        unitPricePaise: unitAmt,
        discountPaise: disc,
        taxRatePercent: 18,
        lineTotalPaise: total,
      }],
      subtotalPaise: unitAmt,
      discountPaise: disc,
      taxPaise: tax,
      grandTotalPaise: total,
      paidPaise: paid,
      outstandingPaise: Math.max(0, total - paid),
      status: st,
    };
    invoices.push(inv);

    if (i < 180 && paid > 0) {
      customerPayments.push({
        ...base(`PAY-2026-${String(customerPayments.length + 1).padStart(4, '0')}`, inv.branchId, 'Completed'),
        memberId: m.id,
        customerName: m.fullName,
        invoiceId: inv.id,
        invoiceRefNo: inv.refNo,
        paymentDate: inv.issueDate,
        amountPaise: paid,
        unallocatedPaise: 0,
        method: pick(['UPI Recorded', 'Cash Recorded', 'Card Payment Recorded', 'Bank Transfer Recorded'] as const, i),
        externalRef: `DEMO-${10000 + i}`,
        recordedBy: 'Deepak Balan',
        status: 'Completed',
      });
    }
  }

  // 35. Refunds (20), Offers (8), Cash Closings (35)
  const refunds: Refund[] = Array.from({ length: 20 }, (_, i) => {
    const inv = invoices[i * 5];
    const req = Math.round(inv.grandTotalPaise * 0.25);
    const st: Refund['status'] = pick(['Requested', 'Under Review', 'Approved', 'Refund Recorded', 'Rejected'], i);
    return {
      ...base(`RFD-2026-${String(i + 1).padStart(4, '0')}`, inv.branchId, st),
      memberId: inv.memberId,
      customerName: inv.customerName,
      invoiceId: inv.id,
      invoiceRefNo: inv.refNo,
      category: pick(['Membership Cancellation', 'PT Package Adjustment', 'Retail Return'] as const, i),
      requestedPaise: req,
      approvedPaise: st === 'Rejected' ? 0 : Math.round(req * 0.9),
      reason: 'Demonstration adjustment request.',
      refundDate: dStr(-(i % 20)),
      method: 'UPI Recorded',
      approvedBy: st === 'Refund Recorded' || st === 'Approved' ? 'Vikram Natarajan' : undefined,
      status: st,
    };
  });

  const offers: DiscountOffer[] = [
    { ...base('OFR-0001', branchIds[0], 'Active'), name: 'Annual Kickstart Offer', code: 'LEO10', offerType: 'New Membership Discount', discountType: 'Percentage', discountValue: 10, minPurchasePaise: rupeesToPaise(5000), maxUsage: 100, usedCount: 28, startDate: dStr(-15), endDate: dStr(45), status: 'Active' },
    { ...base('OFR-0002', branchIds[0], 'Active'), name: 'Renewal Loyalty Bonus', code: 'RENEW500', offerType: 'Renewal Discount', discountType: 'Fixed', discountValue: rupeesToPaise(500), minPurchasePaise: rupeesToPaise(3000), maxUsage: 200, usedCount: 64, startDate: dStr(-30), endDate: dStr(60), status: 'Active' },
    { ...base('OFR-0003', branchIds[1], 'Active'), name: 'PT Starter Bundle', code: 'PT5OFF', offerType: 'PT Package Offer', discountType: 'Percentage', discountValue: 5, minPurchasePaise: rupeesToPaise(3500), maxUsage: 50, usedCount: 14, startDate: dStr(-10), endDate: dStr(30), status: 'Active' },
    { ...base('OFR-0004', branchIds[2], 'Active'), name: 'Family Fitness Savings', code: 'FAMILY1500', offerType: 'Family Membership Offer', discountType: 'Fixed', discountValue: rupeesToPaise(1500), minPurchasePaise: rupeesToPaise(20000), maxUsage: 40, usedCount: 9, startDate: dStr(-20), endDate: dStr(50), status: 'Active' },
    { ...base('OFR-0005', branchIds[3], 'Active'), name: 'Member Referral Credit', code: 'REF500', offerType: 'Referral Benefit', discountType: 'Fixed', discountValue: rupeesToPaise(500), minPurchasePaise: rupeesToPaise(1499), maxUsage: 300, usedCount: 41, startDate: dStr(-60), endDate: dStr(120), status: 'Active' },
    { ...base('OFR-0006', branchIds[4], 'Scheduled'), name: 'Off-Peak Summer Saver', code: 'OFFPEAK12', offerType: 'Off-Peak Offer', discountType: 'Percentage', discountValue: 12, minPurchasePaise: rupeesToPaise(999), maxUsage: 80, usedCount: 0, startDate: dStr(10), endDate: dStr(70), status: 'Scheduled' },
    { ...base('OFR-0007', branchIds[0], 'Active'), name: 'Corporate Group Rate', code: 'CORP15', offerType: 'Corporate Membership Offer', discountType: 'Percentage', discountValue: 15, minPurchasePaise: rupeesToPaise(9999), maxUsage: 100, usedCount: 19, startDate: dStr(-45), endDate: dStr(90), status: 'Active' },
    { ...base('OFR-0008', branchIds[0], 'Expired'), name: 'Festive Season Offer', code: 'FEST2025', offerType: 'New Membership Discount', discountType: 'Percentage', discountValue: 15, minPurchasePaise: rupeesToPaise(3999), maxUsage: 100, usedCount: 100, startDate: dStr(-120), endDate: dStr(-60), status: 'Expired' },
  ];

  const cashClosings: CashClosing[] = Array.from({ length: 35 }, (_, i) => {
    const opening = rupeesToPaise(5000);
    const mem = rupeesToPaise(8000 + (i % 6) * 2500);
    const pt = rupeesToPaise(3500 + (i % 4) * 1500);
    const ret = rupeesToPaise(1200 + (i % 5) * 400);
    const ref = i % 5 === 0 ? rupeesToPaise(500) : 0;
    const exp = rupeesToPaise(600 + (i % 3) * 300);
    const expected = opening + mem + pt + ret - ref - exp;
    const counted = i === 0 ? expected : expected + (i % 7 === 0 ? -rupeesToPaise(100) : 0);
    return {
      ...base(`CSH-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], i < 2 ? 'Open' : 'Closed'),
      businessDate: dStr(-Math.floor(i / 5)),
      cashierName: 'Deepak Balan',
      openingCashPaise: opening,
      membershipCollectionsPaise: mem,
      ptCollectionsPaise: pt,
      retailCollectionsPaise: ret,
      cashRefundsPaise: ref,
      cashExpensesPaise: exp,
      expectedCashPaise: expected,
      countedCashPaise: counted,
      differencePaise: counted - expected,
      status: i < 2 ? 'Open' : 'Closed',
    };
  });

  // 36. Expenses (100), Supplier Bills (30), Supplier Payments (25)
  const expCats = ['Gym Rent', 'Electricity', 'Water', 'Equipment Maintenance', 'Cleaning Supplies', 'Marketing', 'Internet', 'General Consumables', 'Office Expenses', 'Facility Maintenance'];
  const expenses: Expense[] = Array.from({ length: 100 }, (_, i) => {
    const cat = pick(expCats, i);
    const amt = cat === 'Gym Rent' ? rupeesToPaise(65000) : cat === 'Electricity' ? rupeesToPaise(18500) : rupeesToPaise(2500 + (i % 8) * 1200);
    return {
      ...base(`EXP-2026-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], i < 82 ? 'Approved' : 'Submitted'),
      category: cat,
      description: `${cat} – monthly operational cost (demo)`,
      amountPaise: amt,
      expenseDate: dStr(-(i % 60)),
      vendorOrStaff: suppliers[i % suppliers.length].name,
      paymentMethod: pick(['Bank Transfer Recorded', 'UPI Recorded', 'Cash Recorded'], i),
      paymentStatus: i < 80 ? 'Paid' : 'Unpaid',
      receiptRef: `RCPT-${2000 + i}`,
      status: i < 82 ? 'Approved' : 'Submitted',
    };
  });

  const supplierBills: SupplierBill[] = Array.from({ length: 30 }, (_, i) => {
    const po = purchaseOrders[i % purchaseOrders.length];
    const paid = i < 20 ? po.totalPaise : i < 25 ? Math.round(po.totalPaise * 0.5) : 0;
    const st: SupplierBill['status'] = paid >= po.totalPaise ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Issued';
    return {
      ...base(`SBL-2026-${String(i + 1).padStart(4, '0')}`, po.branchId, st),
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      poRefNo: po.refNo,
      billDate: dStr(-(i % 30)),
      dueDate: dStr(15 - (i % 20)),
      description: `Goods receipt against ${po.refNo}`,
      totalPaise: po.totalPaise,
      paidPaise: paid,
      outstandingPaise: Math.max(0, po.totalPaise - paid),
      status: st,
    };
  });

  const supplierPayments: SupplierPayment[] = Array.from({ length: 25 }, (_, i) => {
    const bill = supplierBills[i];
    return {
      ...base(`SPY-2026-${String(i + 1).padStart(4, '0')}`, bill.branchId, 'Completed'),
      supplierId: bill.supplierId,
      supplierName: bill.supplierName,
      billId: bill.id,
      billRefNo: bill.refNo,
      paymentDate: dStr(-(i % 15)),
      amountPaise: bill.paidPaise || Math.round(bill.totalPaise * 0.5),
      method: 'Bank Transfer Recorded',
      externalRef: `NEFT-DEMO-${5000 + i}`,
      status: 'Completed',
    };
  });

  // 37. Notifications (60)
  const notifCats = [
    { cat: 'Membership Expiry', pri: 'High' as const, path: '/memberships/renewals', msg: 'Membership expires within 7 days. Schedule follow-up.' },
    { cat: 'Equipment Maintenance', pri: 'Medium' as const, path: '/equipment/maintenance', msg: 'Equipment maintenance task scheduled or awaiting inspection.' },
    { cat: 'Low Product Stock', pri: 'Medium' as const, path: '/inventory/stock', msg: 'Retail product stock is below minimum reorder threshold.' },
    { cat: 'Pending Payment', pri: 'High' as const, path: '/billing/invoices', msg: 'Issued invoice has an outstanding balance.' },
    { cat: 'Waiting List Promotion', pri: 'Low' as const, path: '/classes/waitlist', msg: 'Group class waiting list participants awaiting seat confirmation.' },
    { cat: 'Upcoming PT Session', pri: 'Low' as const, path: '/personal-training/schedule', msg: 'Personal training session scheduled today.' },
  ];
  const notifications: AppNotification[] = Array.from({ length: 60 }, (_, i) => {
    const n = pick(notifCats, i);
    return {
      ...base(`NTF-${String(i + 1).padStart(4, '0')}`, branchIds[i % branchIds.length], 'Active'),
      title: `${n.cat} Alert`,
      message: `${n.msg} (${branches[i % branchIds.length].code})`,
      category: n.cat,
      priority: n.pri,
      isRead: i >= 18,
      linkPath: n.path,
      sourceKey: `${n.cat}-${i}`,
      status: 'Active',
    };
  });

  // Sequence counters
  const year = new Date().getFullYear();
  const sequenceCounters: SequenceCounter[] = [
    { prefix: `ENQ-${year}`, nextValue: 101 },
    { prefix: `TRL-${year}`, nextValue: 46 },
    { prefix: `MBR-${year}`, nextValue: 161 },
    { prefix: `MEM`, nextValue: 181 },
    { prefix: `PLN`, nextValue: 11 },
    { prefix: `REN-${year}`, nextValue: 66 },
    { prefix: `FRZ-${year}`, nextValue: 16 },
    { prefix: `CHG-${year}`, nextValue: 13 },
    { prefix: `VST-${year}`, nextValue: 401 },
    { prefix: `TRN`, nextValue: 26 },
    { prefix: `PTP`, nextValue: 11 },
    { prefix: `PTS-${year}`, nextValue: 151 },
    { prefix: `CLS`, nextValue: 13 },
    { prefix: `EQP`, nextValue: 101 },
    { prefix: `MNT-${year}`, nextValue: 26 },
    { prefix: `LKR`, nextValue: 121 },
    { prefix: `EMP`, nextValue: 41 },
    { prefix: `INV-${year}`, nextValue: 201 },
    { prefix: `PAY-${year}`, nextValue: 181 },
    { prefix: `EXP-${year}`, nextValue: 101 },
    { prefix: `PO-${year}`, nextValue: 31 },
  ];

  await db.transaction('rw', db.tables, async () => {
    if (force) {
      await Promise.all(db.tables.map((t) => t.clear()));
    }
    await db.branches.bulkAdd(branches);
    await db.demoUsers.bulkAdd(demoUsers);
    await db.membershipPlans.bulkAdd(membershipPlans);
    await db.workoutZones.bulkAdd(workoutZones);
    await db.trainers.bulkAdd(trainers);
    await db.employees.bulkAdd(employees);
    await db.members.bulkAdd(members);
    await db.memberships.bulkAdd(memberships);
    await db.enquiries.bulkAdd(enquiries);
    await db.trialVisits.bulkAdd(trialVisits);
    await db.membershipRenewals.bulkAdd(membershipRenewals);
    await db.membershipFreezes.bulkAdd(membershipFreezes);
    await db.membershipChanges.bulkAdd(membershipChanges);
    await db.referrals.bulkAdd(referrals);
    await db.lockers.bulkAdd(lockers);
    await db.memberVisits.bulkAdd(memberVisits);
    await db.accessExceptions.bulkAdd(accessExceptions);
    await db.exercises.bulkAdd(exercises);
    await db.workoutTemplates.bulkAdd(workoutTemplates);
    await db.memberWorkoutPlans.bulkAdd(memberWorkoutPlans);
    await db.workoutLogs.bulkAdd(workoutLogs);
    await db.fitnessGoals.bulkAdd(fitnessGoals);
    await db.progressRecords.bulkAdd(progressRecords);
    await db.fitnessChallenges.bulkAdd(fitnessChallenges);
    await db.ptPackages.bulkAdd(ptPackages);
    await db.memberPtPackages.bulkAdd(memberPtPackages);
    await db.ptCreditTransactions.bulkAdd(ptCreditTransactions);
    await db.ptSessions.bulkAdd(ptSessions);
    await db.fitnessClasses.bulkAdd(fitnessClasses);
    await db.classOccurrences.bulkAdd(classOccurrences);
    await db.classReservations.bulkAdd(classReservations);
    await db.equipment.bulkAdd(equipment);
    await db.maintenanceRecords.bulkAdd(maintenanceRecords);
    await db.cleaningTasks.bulkAdd(cleaningTasks);
    await db.employeeShifts.bulkAdd(employeeShifts);
    await db.employeeLeave.bulkAdd(employeeLeave);
    await db.staffAttendance.bulkAdd(staffAttendance);
    await db.commissionRecords.bulkAdd(commissionRecords);
    await db.staffPayments.bulkAdd(staffPayments);
    await db.suppliers.bulkAdd(suppliers);
    await db.products.bulkAdd(products);
    await db.productBatches.bulkAdd(productBatches);
    await db.purchaseOrders.bulkAdd(purchaseOrders);
    await db.stockTransfers.bulkAdd(stockTransfers);
    await db.invoices.bulkAdd(invoices);
    await db.customerPayments.bulkAdd(customerPayments);
    await db.refunds.bulkAdd(refunds);
    await db.offers.bulkAdd(offers);
    await db.cashClosings.bulkAdd(cashClosings);
    await db.expenses.bulkAdd(expenses);
    await db.supplierBills.bulkAdd(supplierBills);
    await db.supplierPayments.bulkAdd(supplierPayments);
    await db.notifications.bulkAdd(notifications);
    await db.sequenceCounters.bulkAdd(sequenceCounters);
    await db.activityLogs.add({
      id: uid(),
      timestamp: now,
      demoUser: 'System Seed',
      module: 'System',
      recordRef: 'INIT',
      actionType: 'Initialize',
      summary: 'Initialized LEO Gym ERP demonstration dataset across 5 branches.',
      branchId: 'all',
    });
    await db.settings.bulkPut([
      { key: 'businessName', value: 'LEO Fitness Manager', updatedAt: now },
      { key: 'currency', value: 'INR', updatedAt: now },
      { key: 'timezone', value: 'Asia/Kolkata', updatedAt: now },
      { key: 'defaultTaxRate', value: '18', updatedAt: now },
      { key: 'allowDuplicateCheckIn', value: 'false', updatedAt: now },
      { key: 'expiryReminderDays', value: '7', updatedAt: now },
    ]);
  });

  return true;
}
