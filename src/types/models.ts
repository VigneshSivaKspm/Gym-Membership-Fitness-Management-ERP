export interface BaseRecord {
  id: string;
  refNo: string;
  branchId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  archivedAt?: string;
}

export interface Branch extends BaseRecord {
  name: string;
  code: string;
  city: string;
  location: string;
  phone: string;
  email: string;
  managerName: string;
  openingTime: string;
  closingTime: string;
  capacity: number;
  lockerCount: number;
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  branchId: string;
  title: string;
  status: 'Active' | 'Inactive';
}

export interface MembershipPlan extends BaseRecord {
  code: string;
  name: string;
  description: string;
  durationValue: number;
  durationUnit: 'Days' | 'Months' | 'Years';
  pricePaise: number;
  joiningFeePaise: number;
  taxRatePercent: number;
  eligibleBranchIds: string[];
  accessHours: string; // e.g., "All Hours" or "Off-Peak (10:00 - 16:00)"
  isOffPeak: boolean;
  visitLimit?: number;
  includesClasses: boolean;
  includedPtSessions: number;
  freezeAllowed: boolean;
  maxFreezeDays: number;
  maxBeneficiaries: number;
  category: 'Standard' | 'Premium' | 'Off-Peak' | 'Day Pass' | 'Family' | 'Corporate';
}

export interface Member extends BaseRecord {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  preferredTime: 'Morning' | 'Afternoon' | 'Evening' | 'Flexible';
  activityInterests: string[];
  referralSource: string;
  assignedTrainerId?: string;
  notes?: string;
  joinedDate: string;
  segment?: string;
}

export interface Membership extends BaseRecord {
  memberId: string;
  planId: string;
  planSnapshot: {
    name: string;
    code: string;
    pricePaise: number;
    durationValue: number;
    durationUnit: string;
    accessHours: string;
    isOffPeak: boolean;
    includesClasses: boolean;
    includedPtSessions: number;
    freezeAllowed: boolean;
    maxFreezeDays: number;
    maxBeneficiaries: number;
    eligibleBranchIds: string[];
  };
  startDate: string; // inclusive YYYY-MM-DD
  endDate: string;   // exclusive YYYY-MM-DD
  originalEndDate: string;
  totalFreezeDaysUsed: number;
  visitLimit?: number;
  visitsUsed: number;
  invoiceId?: string;
  paymentStatus: 'Paid' | 'Partially Paid' | 'Unpaid' | 'Waived';
  isFamily: boolean;
  beneficiaryNames?: string[];
  corporateOrg?: string;
  assignedExecutive?: string;
  renewalCount: number;
  status: 'Draft' | 'Awaiting Payment' | 'Scheduled Activation' | 'Active' | 'Frozen' | 'Expired' | 'Cancelled';
}

export interface Enquiry extends BaseRecord {
  enquiryDate: string;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  planInterestId?: string;
  planInterestName: string;
  preferredTime: string;
  ptInterest: boolean;
  trialRequired: boolean;
  leadSource: string;
  assignedExecutive: string;
  nextFollowUp?: string;
  estimatedValuePaise: number;
  priority: 'High' | 'Medium' | 'Low';
  notes?: string;
  convertedMemberId?: string;
  status:
    | 'New'
    | 'Contacted'
    | 'Trial Scheduled'
    | 'Trial Completed'
    | 'Membership Discussion'
    | 'Offer Prepared'
    | 'Awaiting Payment'
    | 'Converted'
    | 'Lost'
    | 'Archived';
}

export interface TrialVisit extends BaseRecord {
  enquiryId?: string;
  visitorName: string;
  phone: string;
  trialType: 'Facility Tour' | 'One-Day Gym Trial' | 'Group Class Trial' | 'Introductory Trainer Session';
  scheduledDate: string;
  scheduledTime: string;
  assignedStaff: string;
  feePaise: number;
  notes?: string;
  status: 'Scheduled' | 'Checked In' | 'Completed' | 'Follow-Up Required' | 'Converted' | 'Cancelled' | 'No-Show';
}

export interface MembershipRenewal extends BaseRecord {
  memberId: string;
  existingMembershipId: string;
  currentPlanName: string;
  currentEndDate: string;
  proposedPlanId: string;
  proposedPlanName: string;
  proposedStartDate: string;
  renewalPricePaise: number;
  discountPaise: number;
  assignedExecutive: string;
  paymentStatus: 'Pending' | 'Paid';
  notes?: string;
  status: 'Pending' | 'Follow-Up' | 'Awaiting Payment' | 'Renewed' | 'Lost';
}

export interface MembershipFreeze extends BaseRecord {
  memberId: string;
  membershipId: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  approvedBy?: string;
  extensionApplied: boolean;
  notes?: string;
  status: 'Requested' | 'Approved' | 'Active' | 'Completed' | 'Rejected' | 'Cancelled';
}

export interface MembershipChange extends BaseRecord {
  memberId: string;
  membershipId: string;
  changeType: 'Upgrade' | 'Downgrade' | 'Cancellation';
  currentPlanName: string;
  proposedPlanName?: string;
  effectiveDate: string;
  adjustmentPaise: number;
  refundEligiblePaise: number;
  reason: string;
  approvedBy?: string;
  status: 'Requested' | 'Approved' | 'Completed' | 'Rejected';
}

export interface Referral extends BaseRecord {
  referringMemberId: string;
  referredName: string;
  referredPhone: string;
  referralDate: string;
  convertedMemberId?: string;
  rewardDescription: string;
  rewardValuePaise: number;
  rewardStatus: 'Pending' | 'Eligible' | 'Issued' | 'Void';
  status: 'Referred' | 'Trial' | 'Converted' | 'Rewarded';
}

export interface MemberVisit extends BaseRecord {
  memberId: string;
  membershipId?: string;
  visitType: 'Regular Gym Visit' | 'Trial Visit' | 'Personal Training Visit' | 'Group Class Visit' | 'Approved Guest Visit';
  checkInTime: string;
  checkOutTime?: string;
  durationMinutes?: number;
  zoneId?: string;
  lockerId?: string;
  recordedBy: string;
  notes?: string;
  status: 'Checked In' | 'Checked Out' | 'Corrected';
}

export interface AccessException extends BaseRecord {
  memberId: string;
  membershipId?: string;
  exceptionType: string;
  reason: string;
  approvedBy: string;
  timestamp: string;
  status: 'Approved' | 'Rejected' | 'Pending';
}

export interface Exercise extends BaseRecord {
  name: string;
  category:
    | 'General Mobility'
    | 'Cardiovascular Activities'
    | 'Resistance Training'
    | 'Functional Training'
    | 'Balance Activities'
    | 'Bodyweight Movements'
    | 'Flexibility Activities';
  muscleGroup: string;
  equipment: string;
  experienceLevel: 'General / Beginner-Friendly' | 'Intermediate' | 'All Levels';
  notes: string;
  status: 'Active' | 'Archived';
}

export interface WorkoutTemplate extends BaseRecord {
  name: string;
  category: string;
  description: string;
  trainerId?: string;
  items: { exerciseId: string; exerciseName: string; sets: number; reps: string; restSeconds: number }[];
  status: 'Active' | 'Archived';
}

export interface MemberWorkoutPlan extends BaseRecord {
  memberId: string;
  trainerId: string;
  title: string;
  templateId?: string;
  goalCategory: string;
  startDate: string;
  reviewDate: string;
  notes?: string;
  items: { exerciseId: string; exerciseName: string; sets: number; reps: string; restSeconds: number }[];
  status: 'Draft' | 'Assigned' | 'Active' | 'Under Review' | 'Completed' | 'Archived';
}

export interface WorkoutLog extends BaseRecord {
  memberId: string;
  workoutPlanId?: string;
  trainerId?: string;
  logDate: string;
  exerciseName: string;
  setsCompleted: number;
  repsCompleted: string;
  durationMinutes: number;
  notes?: string;
  status: 'Planned' | 'Started' | 'Completed' | 'Partially Completed' | 'Skipped';
}

export interface FitnessGoal extends BaseRecord {
  memberId: string;
  trainerId?: string;
  category: string;
  title: string;
  description: string;
  startDate: string;
  reviewDate: string;
  progressPercent: number;
  status: 'Active' | 'Achieved' | 'Paused';
}

export interface ProgressRecord extends BaseRecord {
  memberId: string;
  recordDate: string;
  metricLabel: string;
  metricValue: string;
  notes?: string;
  isFictional: boolean;
}

export interface FitnessChallenge extends BaseRecord {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  completionCriteria: string;
  participantCount: number;
  maxParticipants: number;
  reward: string;
  status: 'Active' | 'Upcoming' | 'Completed';
}

export interface Trainer extends BaseRecord {
  name: string;
  employeeRef: string;
  category: string;
  specializations: string[];
  employmentType: 'Full-Time' | 'Part-Time' | 'Freelance';
  workingHours: string;
  defaultSessionMinutes: number;
  ptRatePaise: number;
  commissionPercent: number;
  assignedMembersCount: number;
  rating: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface PtPackage extends BaseRecord {
  name: string;
  sessionCount: number;
  sessionDurationMinutes: number;
  pricePaise: number;
  validityDays: number;
  eligibleBranchIds: string[];
  commissionPercent: number;
  description: string;
  status: 'Active' | 'Archived';
}

export interface MemberPtPackage extends BaseRecord {
  memberId: string;
  trainerId: string;
  packageId: string;
  packageName: string;
  purchaseDate: string;
  expiryDate: string;
  initialSessions: number;
  reservedSessions: number;
  completedSessions: number;
  availableSessions: number;
  pricePaise: number;
  invoiceId?: string;
  status: 'Active' | 'Exhausted' | 'Expired' | 'Cancelled';
}

export interface PtCreditTransaction extends BaseRecord {
  memberId: string;
  memberPtPackageId: string;
  trainerId: string;
  type:
    | 'Session Issued'
    | 'Session Reserved'
    | 'Reservation Released'
    | 'Session Completed'
    | 'Session Restored'
    | 'Session Expired'
    | 'Approved Adjustment';
  quantity: number; // positive credit or negative debit
  transactionDate: string;
  notes?: string;
}

export interface PtSession extends BaseRecord {
  memberId: string;
  trainerId: string;
  memberPtPackageId: string;
  zoneId?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  category: string;
  notes?: string;
  status: 'Requested' | 'Confirmed' | 'Checked In' | 'In Progress' | 'Completed' | 'Rescheduled' | 'Cancelled' | 'No-Show';
}

export interface FitnessClass extends BaseRecord {
  name: string;
  category: string;
  description: string;
  level: string;
  durationMinutes: number;
  maxCapacity: number;
  dropInPricePaise: number;
  defaultInstructorId?: string;
  requiredStudio: string;
  status: 'Active' | 'Archived';
}

export interface ClassOccurrence extends BaseRecord {
  classId: string;
  className: string;
  category: string;
  instructorId: string;
  studio: string;
  sessionDate: string;
  startTime: string;
  durationMinutes: number;
  capacity: number;
  reservedCount: number;
  waitlistCount: number;
  attendedCount: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
}

export interface ClassReservation extends BaseRecord {
  occurrenceId: string;
  className: string;
  memberId: string;
  sessionDate: string;
  startTime: string;
  reservationDate: string;
  queuePosition?: number;
  status: 'Reserved' | 'Waitlisted' | 'Confirmed' | 'Checked In' | 'Attended' | 'No-Show' | 'Cancelled';
}

export interface WorkoutZone extends BaseRecord {
  name: string;
  zoneType: string;
  capacity: number;
  currentOccupancy: number;
  supervisorName: string;
  openingHours: string;
  status: 'Available' | 'In Use' | 'Temporarily Restricted' | 'Cleaning' | 'Maintenance' | 'Closed';
}

export interface Equipment extends BaseRecord {
  name: string;
  category: 'Cardio' | 'Strength' | 'Free Weights' | 'Functional' | 'General Facilities';
  brand: string;
  model: string;
  assetTag: string;
  zoneId: string;
  trackingType: 'Serialized' | 'Quantity';
  quantity: number;
  serviceableQuantity: number;
  purchaseDate: string;
  purchaseCostPaise: number;
  condition: 'Excellent' | 'Good' | 'Fair' | 'Needs Service';
  lastInspection?: string;
  nextMaintenance?: string;
  status: 'Available' | 'In Use' | 'Maintenance' | 'Out of Service';
}

export interface MaintenanceRecord extends BaseRecord {
  equipmentId: string;
  equipmentName: string;
  maintenanceType: 'Preventive' | 'Corrective' | 'Inspection';
  issue: string;
  reportedDate: string;
  scheduledDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  technician: string;
  vendor?: string;
  estimatedCostPaise: number;
  actualCostPaise: number;
  resolutionNotes?: string;
  status: 'Reported' | 'Scheduled' | 'In Progress' | 'Awaiting Parts' | 'Inspection Pending' | 'Completed' | 'Cancelled';
}

export interface Locker extends BaseRecord {
  lockerNumber: string;
  zone: string;
  size: 'Standard' | 'Large';
  currentMemberId?: string;
  allocatedAt?: string;
  depositPaise: number;
  status: 'Available' | 'Reserved' | 'Occupied' | 'Cleaning' | 'Maintenance' | 'Out of Service';
}

export interface CleaningTask extends BaseRecord {
  zoneId: string;
  zoneName: string;
  category: string;
  assignedTo: string;
  scheduledDate: string;
  dueTime: string;
  priority: 'Normal' | 'High';
  notes?: string;
  status: 'Scheduled' | 'Assigned' | 'In Progress' | 'Completed' | 'Inspection Pending' | 'Rework Required' | 'Cancelled';
}

export interface Employee extends BaseRecord {
  name: string;
  department: string;
  designation: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Freelance';
  phone: string;
  email: string;
  joiningDate: string;
  skills: string[];
  monthlySalaryPaise: number;
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface EmployeeShift extends BaseRecord {
  employeeId: string;
  employeeName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  duty: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface EmployeeLeave extends BaseRecord {
  employeeId: string;
  employeeName: string;
  leaveType: 'Casual' | 'Paid' | 'Personal' | 'Emergency';
  startDate: string;
  endDate: string;
  reason: string;
  approvedBy?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
}

export interface StaffAttendance extends BaseRecord {
  employeeId: string;
  employeeName: string;
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  breakMinutes: number;
  workingHours: number;
  remarks?: string;
  status: 'Present' | 'Late' | 'Absent' | 'Partial Shift' | 'Approved Leave' | 'Holiday' | 'Not Marked';
}

export interface CommissionRecord extends BaseRecord {
  employeeId: string;
  employeeName: string;
  sourceType: 'Membership Enrollment' | 'Membership Renewal' | 'PT Package Sale' | 'PT Session Completed' | 'Retail Sale';
  sourceRefNo: string;
  baseAmountPaise: number;
  ratePercent: number;
  commissionPaise: number;
  earnedDate: string;
  status: 'Pending' | 'Approved' | 'Paid Recorded' | 'Reversed';
}

export interface StaffPayment extends BaseRecord {
  employeeId: string;
  employeeName: string;
  period: string;
  basePayPaise: number;
  commissionPaise: number;
  allowancesPaise: number;
  totalPayablePaise: number;
  paymentDate?: string;
  paymentMethod?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Partially Recorded' | 'Paid Recorded' | 'Cancelled';
}

export interface InvoiceItem {
  description: string;
  itemType: 'Membership' | 'PT Package' | 'Class' | 'Retail' | 'Locker' | 'Fee';
  refId?: string;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
  lineTotalPaise: number;
}

export interface Invoice extends BaseRecord {
  memberId?: string;
  customerName: string;
  invoiceType:
    | 'Membership Purchase'
    | 'Membership Renewal'
    | 'Membership Upgrade'
    | 'Day Pass'
    | 'PT Package Purchase'
    | 'Retail Product Sale'
    | 'Group Class Drop-In'
    | 'Locker Rental'
    | 'Combined Invoice';
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  notes?: string;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';
}

export interface CustomerPayment extends BaseRecord {
  memberId?: string;
  customerName: string;
  invoiceId?: string;
  invoiceRefNo?: string;
  paymentDate: string;
  amountPaise: number;
  unallocatedPaise: number;
  method: 'Cash Recorded' | 'UPI Recorded' | 'Bank Transfer Recorded' | 'Card Payment Recorded' | 'Other Recorded Method';
  externalRef: string;
  recordedBy: string;
  notes?: string;
  status: 'Completed' | 'Reversed';
}

export interface Refund extends BaseRecord {
  memberId?: string;
  customerName: string;
  invoiceId?: string;
  invoiceRefNo?: string;
  category: 'Membership Cancellation' | 'PT Package Adjustment' | 'Retail Return' | 'Overpayment';
  requestedPaise: number;
  approvedPaise: number;
  reason: string;
  refundDate: string;
  method: string;
  approvedBy?: string;
  status: 'Requested' | 'Under Review' | 'Approved' | 'Rejected' | 'Refund Recorded' | 'Reversed';
}

export interface DiscountOffer extends BaseRecord {
  name: string;
  code: string;
  offerType: string;
  discountType: 'Percentage' | 'Fixed';
  discountValue: number; // percent or paise
  minPurchasePaise: number;
  maxUsage: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Scheduled' | 'Expired' | 'Inactive';
}

export interface CashClosing extends BaseRecord {
  businessDate: string;
  cashierName: string;
  openingCashPaise: number;
  membershipCollectionsPaise: number;
  ptCollectionsPaise: number;
  retailCollectionsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  expectedCashPaise: number;
  countedCashPaise: number;
  differencePaise: number;
  notes?: string;
  status: 'Open' | 'Submitted' | 'Review Required' | 'Closed' | 'Reopened';
}

export interface Product extends BaseRecord {
  sku: string;
  name: string;
  category: string;
  brand: string;
  purchaseCostPaise: number;
  retailPricePaise: number;
  stockQty: number;
  minStockQty: number;
  unit: string;
  isConsumable: boolean;
  batchTracked: boolean;
  nearestExpiry?: string;
  status: 'Active' | 'Low Stock' | 'Out of Stock' | 'Archived';
}

export interface ProductBatch extends BaseRecord {
  productId: string;
  productName: string;
  batchNumber: string;
  supplierName: string;
  receiptDate: string;
  expiryDate?: string;
  receivedQty: number;
  remainingQty: number;
  unitCostPaise: number;
  status: 'Active' | 'Near Expiry' | 'Expired' | 'Quarantined' | 'Exhausted';
}

export interface Supplier extends BaseRecord {
  name: string;
  categories: string[];
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
}

export interface PurchaseOrder extends BaseRecord {
  supplierId: string;
  supplierName: string;
  orderDate: string;
  expectedDate: string;
  items: { productName: string; productId?: string; qty: number; receivedQty: number; unitCostPaise: number }[];
  totalPaise: number;
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Ordered Manually' | 'Partially Received' | 'Received' | 'Closed' | 'Cancelled';
}

export interface StockTransfer extends BaseRecord {
  sourceBranchId: string;
  destinationBranchId: string;
  productId: string;
  productName: string;
  qty: number;
  transferDate: string;
  status: 'Draft' | 'Dispatched' | 'Received' | 'Cancelled';
}

export interface Expense extends BaseRecord {
  category: string;
  description: string;
  amountPaise: number;
  expenseDate: string;
  vendorOrStaff?: string;
  paymentMethod: string;
  paymentStatus: 'Paid' | 'Unpaid';
  receiptRef?: string;
  notes?: string;
  status: 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Void';
}

export interface SupplierBill extends BaseRecord {
  supplierId: string;
  supplierName: string;
  poRefNo?: string;
  billDate: string;
  dueDate: string;
  description: string;
  totalPaise: number;
  paidPaise: number;
  outstandingPaise: number;
  status: 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue';
}

export interface SupplierPayment extends BaseRecord {
  supplierId: string;
  supplierName: string;
  billId?: string;
  billRefNo?: string;
  paymentDate: string;
  amountPaise: number;
  method: string;
  externalRef: string;
  status: 'Completed' | 'Reversed';
}

export interface AppDocument extends BaseRecord {
  title: string;
  category: string;
  relatedRef?: string;
  version: number;
  fileSizeBytes: number;
  mimeType: string;
  notes?: string;
  blob?: Blob;
  status: 'Active' | 'Archived';
}

export interface AppNotification extends BaseRecord {
  title: string;
  message: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High';
  isRead: boolean;
  linkPath?: string;
  sourceKey?: string;
  status: 'Active' | 'Dismissed';
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  demoUser: string;
  module: string;
  recordRef: string;
  actionType: string;
  summary: string;
  reason?: string;
  branchId: string;
}

export interface AppSetting {
  key: string;
  value: string;
  updatedAt: string;
}

export interface SequenceCounter {
  prefix: string;
  nextValue: number;
}
