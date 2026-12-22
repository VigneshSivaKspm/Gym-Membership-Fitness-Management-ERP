import { addDays, addMonths, addYears, differenceInCalendarDays, parseISO, format, isValid } from 'date-fns';
import type {
  Membership,
  MembershipPlan,
  MemberVisit,
  MemberPtPackage,
  PtSession,
  ClassOccurrence,
  Invoice,
  InvoiceItem,
  EmployeeShift,
  Equipment,
} from '@/types/models';

/**
 * Compute exclusive endDate (start-inclusive, end-exclusive) for a membership term.
 */
export function computeMembershipEndDate(
  startDateISO: string,
  durationValue: number,
  durationUnit: 'Days' | 'Months' | 'Years'
): string {
  const start = parseISO(startDateISO);
  if (!isValid(start)) return startDateISO;
  let end: Date;
  if (durationUnit === 'Days') end = addDays(start, durationValue);
  else if (durationUnit === 'Years') end = addYears(start, durationValue);
  else end = addMonths(start, durationValue);
  return format(end, 'yyyy-MM-dd');
}

/**
 * Evaluate membership status locally based on current date (YYYY-MM-DD).
 * Uses start-inclusive, end-exclusive interval [startDate, endDate).
 */
export function evaluateMembershipStatus(
  membership: Pick<Membership, 'startDate' | 'endDate' | 'status' | 'paymentStatus'>,
  asOfDateISO: string = format(new Date(), 'yyyy-MM-dd')
): Membership['status'] {
  if (membership.status === 'Cancelled' || membership.status === 'Draft' || membership.status === 'Awaiting Payment') {
    return membership.status;
  }
  if (membership.status === 'Frozen') return 'Frozen';
  if (asOfDateISO < membership.startDate) return 'Scheduled Activation';
  if (asOfDateISO >= membership.endDate) return 'Expired';
  return 'Active';
}

export function daysUntilExpiry(endDateISO: string, asOfDateISO: string = format(new Date(), 'yyyy-MM-dd')): number {
  const end = parseISO(endDateISO);
  const now = parseISO(asOfDateISO);
  if (!isValid(end) || !isValid(now)) return 0;
  return differenceInCalendarDays(end, now);
}

/**
 * Check if a membership is eligible for check-in at a given branch and date/time.
 */
export interface CheckInEligibilityResult {
  allowed: boolean;
  reasons: string[];
}

export function validateCheckInEligibility(params: {
  membership: Membership | undefined;
  branchId: string;
  currentBranchOccupancy: number;
  branchCapacity: number;
  hasOpenVisit: boolean;
  asOfDateISO?: string;
  currentHour?: number;
}): CheckInEligibilityResult {
  const reasons: string[] = [];
  const today = params.asOfDateISO ?? format(new Date(), 'yyyy-MM-dd');
  const hour = params.currentHour ?? new Date().getHours();

  if (params.hasOpenVisit) {
    reasons.push('Member already has an active open visit (duplicate check-in blocked).');
  }
  if (!params.membership) {
    reasons.push('No membership record found for this member.');
  } else {
    const status = evaluateMembershipStatus(params.membership, today);
    if (status === 'Expired') reasons.push('Membership has expired.');
    else if (status === 'Frozen') reasons.push('Membership is currently frozen.');
    else if (status === 'Cancelled') reasons.push('Membership has been cancelled.');
    else if (status === 'Awaiting Payment' || status === 'Draft') {
      reasons.push('Membership is awaiting payment confirmation before activation.');
    } else if (status === 'Scheduled Activation') {
      reasons.push(`Membership activates on ${params.membership.startDate}.`);
    }

    if (
      params.membership.planSnapshot.eligibleBranchIds.length > 0 &&
      !params.membership.planSnapshot.eligibleBranchIds.includes(params.branchId)
    ) {
      reasons.push('Membership does not grant access to this branch.');
    }

    if (params.membership.planSnapshot.isOffPeak && (hour < 10 || hour >= 16)) {
      reasons.push('Off-peak membership is valid only between 10:00 and 16:00.');
    }

    if (
      params.membership.visitLimit !== undefined &&
      params.membership.visitLimit > 0 &&
      params.membership.visitsUsed >= params.membership.visitLimit
    ) {
      reasons.push('Membership visit allowance has been fully used.');
    }
  }

  if (params.branchCapacity > 0 && params.currentBranchOccupancy >= params.branchCapacity) {
    reasons.push('Branch has reached its configured operational capacity.');
  }

  return { allowed: reasons.length === 0, reasons };
}

/**
 * Calculate invoice totals in integer paise.
 */
export function calculateInvoiceTotals(items: InvoiceItem[], extraDiscountPaise = 0): {
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
} {
  let subtotalPaise = 0;
  let itemDiscounts = 0;
  let taxPaise = 0;

  for (const item of items) {
    const gross = Math.round(item.quantity * item.unitPricePaise);
    const disc = Math.min(gross, Math.max(0, item.discountPaise));
    const taxable = gross - disc;
    const tax = Math.round((taxable * (item.taxRatePercent || 0)) / 100);
    subtotalPaise += gross;
    itemDiscounts += disc;
    taxPaise += tax;
  }

  const totalDiscount = Math.min(subtotalPaise, itemDiscounts + Math.max(0, extraDiscountPaise));
  const grandTotalPaise = Math.max(0, subtotalPaise - totalDiscount + taxPaise);
  return { subtotalPaise, discountPaise: totalDiscount, taxPaise, grandTotalPaise };
}

/**
 * Validate PT session credit redemption without negative balance.
 */
export function canReservePtSession(pkg: MemberPtPackage, asOfDateISO: string = format(new Date(), 'yyyy-MM-dd')): CheckInEligibilityResult {
  const reasons: string[] = [];
  if (pkg.status !== 'Active') reasons.push(`PT package status is ${pkg.status}.`);
  if (asOfDateISO >= pkg.expiryDate) reasons.push('PT package has expired.');
  if (pkg.availableSessions < 1) reasons.push('No available PT session credits remaining.');
  return { allowed: reasons.length === 0, reasons };
}

/**
 * Detect overlapping time slots (HH:mm format on same date).
 */
export function timeRangesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && startB < endA;
}

export function hasTrainerConflict(
  existingSessions: PtSession[],
  trainerId: string,
  sessionDate: string,
  startTime: string,
  endTime: string,
  excludeSessionId?: string
): boolean {
  return existingSessions.some(
    (s) =>
      s.id !== excludeSessionId &&
      s.trainerId === trainerId &&
      s.sessionDate === sessionDate &&
      !['Cancelled', 'No-Show', 'Rescheduled'].includes(s.status) &&
      timeRangesOverlap(startTime, endTime, s.startTime, s.endTime)
  );
}

/**
 * Calculate class fill rate percentage.
 */
export function calculateClassFillRate(occ: Pick<ClassOccurrence, 'capacity' | 'reservedCount' | 'attendedCount'>): number {
  if (occ.capacity <= 0) return 0;
  return Math.min(100, Math.round((Math.max(occ.reservedCount, occ.attendedCount) / occ.capacity) * 100));
}

/**
 * Calculate retention rate between active memberships and total unique enrolled members.
 */
export function calculateRetentionRate(activeMemberIds: Set<string>, totalEligibleMemberIds: Set<string>): number {
  if (totalEligibleMemberIds.size === 0) return 0;
  let retained = 0;
  totalEligibleMemberIds.forEach((id) => {
    if (activeMemberIds.has(id)) retained++;
  });
  return Math.round((retained / totalEligibleMemberIds.size) * 100);
}

/**
 * Calculate trainer utilization percentage.
 */
export function calculateTrainerUtilization(completedMinutes: number, availableMinutes: number): number {
  if (availableMinutes <= 0) return 0;
  return Math.min(100, Math.round((completedMinutes / availableMinutes) * 100));
}

/**
 * Calculate staff working hours from HH:mm strings minus breakMinutes.
 */
export function calculateWorkingHours(checkIn?: string, checkOut?: string, breakMinutes = 0): number {
  if (!checkIn || !checkOut) return 0;
  const [ih, im] = checkIn.split(':').map(Number);
  const [oh, om] = checkOut.split(':').map(Number);
  if ([ih, im, oh, om].some((n) => Number.isNaN(n))) return 0;
  const totalMins = oh * 60 + om - (ih * 60 + im) - Math.max(0, breakMinutes);
  return Math.max(0, Math.round((totalMins / 60) * 100) / 100);
}

/**
 * Calculate staff shift overlap for same employee and date.
 */
export function hasShiftConflict(
  shifts: EmployeeShift[],
  employeeId: string,
  shiftDate: string,
  startTime: string,
  endTime: string,
  excludeId?: string
): boolean {
  return shifts.some(
    (s) =>
      s.id !== excludeId &&
      s.employeeId === employeeId &&
      s.shiftDate === shiftDate &&
      s.status !== 'Cancelled' &&
      timeRangesOverlap(startTime, endTime, s.startTime, s.endTime)
  );
}

/**
 * Compute freeze allowance remaining on a membership.
 */
export function remainingFreezeDays(membership: Membership): number {
  if (!membership.planSnapshot.freezeAllowed) return 0;
  return Math.max(0, membership.planSnapshot.maxFreezeDays - membership.totalFreezeDaysUsed);
}

/**
 * Compute refund eligibility (conservative illustrative rule: proportional unused value minus 10% admin fee).
 */
export function calculateEligibleRefundPaise(
  paidPaise: number,
  startDateISO: string,
  endDateISO: string,
  cancelDateISO: string
): number {
  if (paidPaise <= 0) return 0;
  const totalDays = Math.max(1, differenceInCalendarDays(parseISO(endDateISO), parseISO(startDateISO)));
  const remainingDays = Math.max(0, differenceInCalendarDays(parseISO(endDateISO), parseISO(cancelDateISO)));
  const unusedRatio = Math.min(1, remainingDays / totalDays);
  const grossUnused = Math.round(paidPaise * unusedRatio);
  const adminFee = Math.round(grossUnused * 0.1);
  return Math.max(0, grossUnused - adminFee);
}

/**
 * Separate recognized service value vs package sales to prevent double-counting.
 */
export function computeAllocatedPtValue(packages: MemberPtPackage[]): {
  totalPurchasedPaise: number;
  allocatedCompletedPaise: number;
  remainingPrepaidPaise: number;
} {
  let totalPurchasedPaise = 0;
  let allocatedCompletedPaise = 0;
  let remainingPrepaidPaise = 0;

  for (const pkg of packages) {
    if (pkg.status === 'Cancelled') continue;
    totalPurchasedPaise += pkg.pricePaise;
    const perSession = pkg.initialSessions > 0 ? pkg.pricePaise / pkg.initialSessions : 0;
    const completedVal = Math.round(perSession * pkg.completedSessions);
    allocatedCompletedPaise += completedVal;
    remainingPrepaidPaise += Math.max(0, pkg.pricePaise - completedVal);
  }
  return { totalPurchasedPaise, allocatedCompletedPaise, remainingPrepaidPaise };
}

export function equipmentAvailabilitySummary(items: Equipment[]): {
  total: number;
  available: number;
  maintenance: number;
  outOfService: number;
} {
  let available = 0;
  let maintenance = 0;
  let outOfService = 0;
  for (const eq of items) {
    if (eq.status === 'Available' || eq.status === 'In Use') available++;
    else if (eq.status === 'Maintenance') maintenance++;
    else outOfService++;
  }
  return { total: items.length, available, maintenance, outOfService };
}

export function invoiceOutstanding(inv: Pick<Invoice, 'grandTotalPaise' | 'paidPaise' | 'status'>): number {
  if (inv.status === 'Void' || inv.status === 'Draft') return 0;
  return Math.max(0, inv.grandTotalPaise - inv.paidPaise);
}

export function calculateCommission(baseAmountPaise: number, ratePercent: number): number {
  if (baseAmountPaise <= 0 || ratePercent <= 0) return 0;
  return Math.round((baseAmountPaise * ratePercent) / 100);
}
