import { describe, it, expect } from 'vitest';
import {
  computeMembershipEndDate,
  evaluateMembershipStatus,
  validateCheckInEligibility,
  calculateInvoiceTotals,
  canReservePtSession,
  hasTrainerConflict,
  calculateClassFillRate,
  calculateRetentionRate,
  calculateWorkingHours,
  computeAllocatedPtValue,
  calculateEligibleRefundPaise,
  calculateCommission,
} from '@/domain/calculations';
import type { Membership, MemberPtPackage, PtSession } from '@/types/models';

const sampleMembership: Membership = {
  id: 'm1',
  refNo: 'MBR-2026-0001',
  branchId: 'b1',
  memberId: 'mem1',
  planId: 'p1',
  planSnapshot: {
    name: 'Quarterly Fitness Plan',
    code: 'QTR-03',
    pricePaise: 399900,
    durationValue: 3,
    durationUnit: 'Months',
    accessHours: 'All Hours',
    isOffPeak: false,
    includesClasses: true,
    includedPtSessions: 0,
    freezeAllowed: true,
    maxFreezeDays: 15,
    maxBeneficiaries: 1,
    eligibleBranchIds: ['b1'],
  },
  startDate: '2026-01-01',
  endDate: '2026-04-01',
  originalEndDate: '2026-04-01',
  totalFreezeDaysUsed: 0,
  visitsUsed: 5,
  paymentStatus: 'Paid',
  isFamily: false,
  renewalCount: 0,
  status: 'Active',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  createdBy: 'test',
  updatedBy: 'test',
};

describe('Membership lifecycle calculations', () => {
  it('computes start-inclusive end-exclusive expiry dates correctly', () => {
    expect(computeMembershipEndDate('2026-01-01', 3, 'Months')).toBe('2026-04-01');
    expect(computeMembershipEndDate('2026-01-01', 1, 'Years')).toBe('2027-01-01');
    expect(computeMembershipEndDate('2026-01-10', 1, 'Days')).toBe('2026-01-11');
  });

  it('evaluates Active, Scheduled, Expired, and Frozen statuses', () => {
    expect(evaluateMembershipStatus(sampleMembership, '2026-02-15')).toBe('Active');
    expect(evaluateMembershipStatus(sampleMembership, '2025-12-31')).toBe('Scheduled Activation');
    expect(evaluateMembershipStatus(sampleMembership, '2026-04-01')).toBe('Expired');
    expect(evaluateMembershipStatus({ ...sampleMembership, status: 'Frozen' }, '2026-02-15')).toBe('Frozen');
  });
});

describe('Check-in eligibility rules', () => {
  it('allows valid active membership within capacity', () => {
    const res = validateCheckInEligibility({
      membership: sampleMembership,
      branchId: 'b1',
      currentBranchOccupancy: 20,
      branchCapacity: 100,
      hasOpenVisit: false,
      asOfDateISO: '2026-02-15',
      currentHour: 11,
    });
    expect(res.allowed).toBe(true);
    expect(res.reasons).toHaveLength(0);
  });

  it('blocks duplicate open visits, expired plans, wrong branch, and full capacity', () => {
    const res = validateCheckInEligibility({
      membership: sampleMembership,
      branchId: 'b2',
      currentBranchOccupancy: 100,
      branchCapacity: 100,
      hasOpenVisit: true,
      asOfDateISO: '2026-05-01',
      currentHour: 11,
    });
    expect(res.allowed).toBe(false);
    expect(res.reasons.length).toBeGreaterThanOrEqual(4);
  });

  it('enforces off-peak hours (10:00-16:00)', () => {
    const offPeak: Membership = {
      ...sampleMembership,
      planSnapshot: { ...sampleMembership.planSnapshot, isOffPeak: true },
    };
    const denied = validateCheckInEligibility({
      membership: offPeak,
      branchId: 'b1',
      currentBranchOccupancy: 10,
      branchCapacity: 100,
      hasOpenVisit: false,
      asOfDateISO: '2026-02-15',
      currentHour: 18,
    });
    expect(denied.allowed).toBe(false);
    const ok = validateCheckInEligibility({
      membership: offPeak,
      branchId: 'b1',
      currentBranchOccupancy: 10,
      branchCapacity: 100,
      hasOpenVisit: false,
      asOfDateISO: '2026-02-15',
      currentHour: 12,
    });
    expect(ok.allowed).toBe(true);
  });
});

describe('Billing & PT credit wallet calculations', () => {
  it('computes invoice totals accurately in integer paise', () => {
    const totals = calculateInvoiceTotals([
      {
        description: 'Quarterly Plan',
        itemType: 'Membership',
        quantity: 1,
        unitPricePaise: 400000,
        discountPaise: 50000,
        taxRatePercent: 18,
        lineTotalPaise: 0,
      },
    ]);
    expect(totals.subtotalPaise).toBe(400000);
    expect(totals.discountPaise).toBe(50000);
    expect(totals.taxPaise).toBe(63000);
    expect(totals.grandTotalPaise).toBe(413000);
  });

  it('prevents PT double-counting by separating package sale vs allocated value', () => {
    const pkg: MemberPtPackage = {
      id: 'pk1', refNo: 'MPK-1', branchId: 'b1', memberId: 'm1', trainerId: 't1',
      packageId: 'p1', packageName: '10 Sessions', purchaseDate: '2026-01-01', expiryDate: '2026-06-01',
      initialSessions: 10, reservedSessions: 1, completedSessions: 4, availableSessions: 5,
      pricePaise: 1000000, status: 'Active', createdAt: '', updatedAt: '', createdBy: '', updatedBy: '',
    };
    const res = computeAllocatedPtValue([pkg]);
    expect(res.totalPurchasedPaise).toBe(1000000);
    expect(res.allocatedCompletedPaise).toBe(400000);
    expect(res.remainingPrepaidPaise).toBe(600000);
    expect(canReservePtSession(pkg, '2026-02-01').allowed).toBe(true);
    expect(canReservePtSession({ ...pkg, availableSessions: 0 }, '2026-02-01').allowed).toBe(false);
  });

  it('detects overlapping trainer appointments', () => {
    const existing: PtSession[] = [
      {
        id: 's1', refNo: 'PTS-1', branchId: 'b1', memberId: 'm1', trainerId: 't1',
        memberPtPackageId: 'pk1', sessionDate: '2026-02-10', startTime: '09:00', endTime: '10:00',
        durationMinutes: 60, category: 'Strength', status: 'Confirmed',
        createdAt: '', updatedAt: '', createdBy: '', updatedBy: '',
      },
    ];
    expect(hasTrainerConflict(existing, 't1', '2026-02-10', '09:30', '10:30')).toBe(true);
    expect(hasTrainerConflict(existing, 't1', '2026-02-10', '10:00', '11:00')).toBe(false);
  });

  it('computes class fill rate, retention, working hours, refund, and commission', () => {
    expect(calculateClassFillRate({ capacity: 20, reservedCount: 15, attendedCount: 0 })).toBe(75);
    expect(calculateRetentionRate(new Set(['a', 'b', 'c']), new Set(['a', 'b', 'c', 'd']))).toBe(75);
    expect(calculateWorkingHours('06:00', '14:00', 30)).toBe(7.5);
    expect(calculateEligibleRefundPaise(100000, '2026-01-01', '2026-01-11', '2026-01-06')).toBe(45000);
    expect(calculateCommission(500000, 10)).toBe(50000);
  });
});
