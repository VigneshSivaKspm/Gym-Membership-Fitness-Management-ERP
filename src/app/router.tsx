import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LiveGymFloorPage } from '@/features/gym-floor/LiveGymFloorPage';
import { TodaySchedulePage, WorkspacePage } from '@/features/overview/TodayAndWorkspacePages';
import { EnquiriesPage, TrialVisitsPage, SalesPipelinePage, ReferralsPage } from '@/features/sales/SalesPages';
import {
  MembersDirectoryPage, MemberDetailPage, MembershipPlansPage, NewMembershipWizardPage,
  RenewalsPage, MembershipChangesPage, FrozenMembershipsPage, ExpiredMembershipsPage,
  FamilyMembershipsPage,
} from '@/features/members/MembersPages';
import {
  MemberCheckInPage, MemberCheckOutPage, AttendanceRegisterPage,
  DigitalMembershipCardsPage, OccupancyHistoryPage, AccessExceptionsPage,
} from '@/features/access/AccessPages';
import {
  ExercisesPage, WorkoutTemplatesPage, MemberWorkoutPlansPage, WorkoutLogsPage,
  FitnessGoalsPage, ProgressRecordsPage, FitnessChallengesPage,
} from '@/features/fitness/FitnessPages';
import {
  TrainersPage, PtPackagesPage, PtWalletsPage, PtSchedulePage, TrainerPerformancePage,
} from '@/features/pt/PersonalTrainingPages';
import {
  ClassCataloguePage, ClassTimetablePage, ClassReservationsPage,
} from '@/features/classes/GroupClassesPages';
import {
  BranchesPage, WorkoutZonesPage, EquipmentPage, MaintenancePage, LockersPage, CleaningTasksPage,
} from '@/features/facilities/FacilitiesPages';
import {
  EmployeesPage, StaffSkillsPage, StaffShiftsPage, StaffAttendancePage,
  StaffLeavePage, StaffCommissionsPage, StaffCompensationPage,
} from '@/features/workforce/WorkforcePages';
import {
  InvoicesPage, PosPage, CustomerPaymentsPage, RefundsPage, DiscountsPage,
  CashClosingPage, ExpensesPage, SupplierBillsPage, SupplierPaymentsPage,
  CashbookPage, FinancialOverviewPage,
} from '@/features/billing/BillingPages';
import {
  ProductsPage, BatchesPage, SuppliersPage, PurchaseOrdersPage, StockTransfersPage,
} from '@/features/inventory/InventoryPages';
import {
  MembershipAnalyticsPage, EngagementAnalyticsPage, BranchPerformancePage, ReportsCentrePage,
} from '@/features/intelligence/IntelligencePages';
import {
  NotificationsPage, DocumentsPage, ActivityHistoryPage, SettingsPage, AboutPage,
} from '@/features/admin/AdminPages';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/gym-floor" element={<LiveGymFloorPage />} />
        <Route path="/today-schedule" element={<TodaySchedulePage />} />
        <Route path="/workspace" element={<WorkspacePage />} />

        {/* Sales & Memberships */}
        <Route path="/sales/enquiries" element={<EnquiriesPage />} />
        <Route path="/sales/trials" element={<TrialVisitsPage />} />
        <Route path="/sales/pipeline" element={<SalesPipelinePage />} />
        <Route path="/sales/referrals" element={<ReferralsPage />} />
        <Route path="/members" element={<MembersDirectoryPage />} />
        <Route path="/members/:id" element={<MemberDetailPage />} />
        <Route path="/memberships" element={<Navigate to="/memberships/plans" replace />} />
        <Route path="/memberships/plans" element={<MembershipPlansPage />} />
        <Route path="/memberships/new" element={<NewMembershipWizardPage />} />
        <Route path="/memberships/renewals" element={<RenewalsPage />} />
        <Route path="/memberships/changes" element={<MembershipChangesPage />} />
        <Route path="/memberships/frozen" element={<FrozenMembershipsPage />} />
        <Route path="/memberships/expired" element={<ExpiredMembershipsPage />} />
        <Route path="/memberships/family" element={<FamilyMembershipsPage />} />

        {/* Attendance & Access */}
        <Route path="/attendance/check-in" element={<MemberCheckInPage />} />
        <Route path="/attendance/check-out" element={<MemberCheckOutPage />} />
        <Route path="/attendance/register" element={<AttendanceRegisterPage />} />
        <Route path="/attendance/cards" element={<DigitalMembershipCardsPage />} />
        <Route path="/attendance/occupancy" element={<OccupancyHistoryPage />} />
        <Route path="/attendance/exceptions" element={<AccessExceptionsPage />} />

        {/* Fitness Management */}
        <Route path="/fitness/exercises" element={<ExercisesPage />} />
        <Route path="/fitness/templates" element={<WorkoutTemplatesPage />} />
        <Route path="/fitness/workouts" element={<MemberWorkoutPlansPage />} />
        <Route path="/fitness/logs" element={<WorkoutLogsPage />} />
        <Route path="/fitness/goals" element={<FitnessGoalsPage />} />
        <Route path="/fitness/progress" element={<ProgressRecordsPage />} />
        <Route path="/fitness/challenges" element={<FitnessChallengesPage />} />

        {/* Personal Training */}
        <Route path="/personal-training/trainers" element={<TrainersPage />} />
        <Route path="/personal-training/packages" element={<PtPackagesPage />} />
        <Route path="/personal-training/wallets" element={<PtWalletsPage />} />
        <Route path="/personal-training/appointments" element={<PtSchedulePage />} />
        <Route path="/personal-training/schedule" element={<PtSchedulePage />} />
        <Route path="/personal-training/sessions" element={<PtSchedulePage />} />
        <Route path="/personal-training/performance" element={<TrainerPerformancePage />} />

        {/* Group Classes */}
        <Route path="/classes/catalogue" element={<ClassCataloguePage />} />
        <Route path="/classes/timetable" element={<ClassTimetablePage />} />
        <Route path="/classes/reservations" element={<ClassReservationsPage />} />
        <Route path="/classes/waitlist" element={<ClassReservationsPage waitlistOnly />} />
        <Route path="/classes/attendance" element={<ClassReservationsPage />} />

        {/* Gym Facilities */}
        <Route path="/facilities/branches" element={<BranchesPage />} />
        <Route path="/facilities/zones" element={<WorkoutZonesPage />} />
        <Route path="/facilities/equipment" element={<EquipmentPage />} />
        <Route path="/equipment/maintenance" element={<MaintenancePage />} />
        <Route path="/facilities/lockers" element={<LockersPage />} />
        <Route path="/facilities/cleaning" element={<CleaningTasksPage />} />

        {/* Workforce */}
        <Route path="/workforce/employees" element={<EmployeesPage />} />
        <Route path="/workforce/skills" element={<StaffSkillsPage />} />
        <Route path="/workforce/shifts" element={<StaffShiftsPage />} />
        <Route path="/workforce/attendance" element={<StaffAttendancePage />} />
        <Route path="/workforce/leave" element={<StaffLeavePage />} />
        <Route path="/workforce/commissions" element={<StaffCommissionsPage />} />
        <Route path="/workforce/compensation" element={<StaffCompensationPage />} />

        {/* Billing & Finance */}
        <Route path="/billing/invoices" element={<InvoicesPage />} />
        <Route path="/billing/pt-invoices" element={<InvoicesPage ptOnly />} />
        <Route path="/billing/pos" element={<PosPage />} />
        <Route path="/billing/payments" element={<CustomerPaymentsPage />} />
        <Route path="/billing/advances" element={<CustomerPaymentsPage />} />
        <Route path="/billing/refunds" element={<RefundsPage />} />
        <Route path="/billing/discounts" element={<DiscountsPage />} />
        <Route path="/billing/cash-closing" element={<CashClosingPage />} />
        <Route path="/billing/expenses" element={<ExpensesPage />} />
        <Route path="/billing/supplier-bills" element={<SupplierBillsPage />} />
        <Route path="/billing/supplier-payments" element={<SupplierPaymentsPage />} />
        <Route path="/billing/cashbook" element={<CashbookPage />} />
        <Route path="/billing/overview" element={<FinancialOverviewPage />} />

        {/* Inventory & Procurement */}
        <Route path="/inventory/products" element={<ProductsPage />} />
        <Route path="/inventory/stock" element={<ProductsPage />} />
        <Route path="/inventory/consumables" element={<ProductsPage consumablesOnly />} />
        <Route path="/inventory/batches" element={<BatchesPage />} />
        <Route path="/inventory/suppliers" element={<SuppliersPage />} />
        <Route path="/inventory/purchase-orders" element={<PurchaseOrdersPage />} />
        <Route path="/inventory/goods-receipts" element={<PurchaseOrdersPage receiptsMode />} />
        <Route path="/inventory/transfers" element={<StockTransfersPage />} />

        {/* Intelligence */}
        <Route path="/analytics/memberships" element={<MembershipAnalyticsPage />} />
        <Route path="/analytics/engagement" element={<EngagementAnalyticsPage />} />
        <Route path="/analytics/trainers" element={<TrainerPerformancePage />} />
        <Route path="/analytics/branches" element={<BranchPerformancePage />} />
        <Route path="/reports" element={<ReportsCentrePage />} />

        {/* Administration */}
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/activity" element={<ActivityHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<AboutPage />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
