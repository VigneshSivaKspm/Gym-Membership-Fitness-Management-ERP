export type RoleId =
  | 'super_admin'
  | 'gym_owner'
  | 'branch_manager'
  | 'membership_exec'
  | 'receptionist'
  | 'personal_trainer'
  | 'class_instructor'
  | 'cashier'
  | 'equipment_manager'
  | 'accountant'
  | 'demo_member';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  description: string;
  allowedGroups: string[];
  canEditSettings: boolean;
  canApproveFinance: boolean;
  canManageData: boolean;
  canViewAllBranches: boolean;
  defaultRoute: string;
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    label: 'Super Administrator',
    description: 'Complete software access across all branches, settings, and data management.',
    allowedGroups: [
      'overview', 'sales', 'access', 'fitness', 'pt', 'classes',
      'facilities', 'workforce', 'billing', 'inventory', 'intelligence', 'admin',
    ],
    canEditSettings: true,
    canApproveFinance: true,
    canManageData: true,
    canViewAllBranches: true,
    defaultRoute: '/dashboard',
  },
  gym_owner: {
    id: 'gym_owner',
    label: 'Gym Owner',
    description: 'Executive oversight of memberships, financials, branches, and productivity.',
    allowedGroups: [
      'overview', 'sales', 'access', 'fitness', 'pt', 'classes',
      'facilities', 'workforce', 'billing', 'inventory', 'intelligence', 'admin',
    ],
    canEditSettings: true,
    canApproveFinance: true,
    canManageData: true,
    canViewAllBranches: true,
    defaultRoute: '/dashboard',
  },
  branch_manager: {
    id: 'branch_manager',
    label: 'Branch Manager',
    description: 'Branch operations, gym floor, staff schedules, trainers, classes, and equipment.',
    allowedGroups: [
      'overview', 'sales', 'access', 'fitness', 'pt', 'classes',
      'facilities', 'workforce', 'billing', 'inventory', 'intelligence',
    ],
    canEditSettings: false,
    canApproveFinance: true,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/gym-floor',
  },
  membership_exec: {
    id: 'membership_exec',
    label: 'Membership Executive',
    description: 'Enquiries, trials, sales pipeline, renewals, and member follow-ups.',
    allowedGroups: ['overview', 'sales', 'access', 'intelligence'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/workspace',
  },
  receptionist: {
    id: 'receptionist',
    label: 'Receptionist',
    description: 'Check-in/out, registrations, lookup, locker allocation, and appointments.',
    allowedGroups: ['overview', 'sales', 'access', 'pt', 'classes', 'facilities'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/attendance/check-in',
  },
  personal_trainer: {
    id: 'personal_trainer',
    label: 'Personal Trainer',
    description: 'Assigned members, PT schedule, workout templates, and session completions.',
    allowedGroups: ['overview', 'fitness', 'pt', 'classes'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/workspace',
  },
  class_instructor: {
    id: 'class_instructor',
    label: 'Group Class Instructor',
    description: 'Assigned class timetable, reservations, and attendance.',
    allowedGroups: ['overview', 'classes', 'fitness'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/classes/timetable',
  },
  cashier: {
    id: 'cashier',
    label: 'Cashier',
    description: 'Billing, POS, payments, receipts, discounts, and daily cash closing.',
    allowedGroups: ['overview', 'sales', 'billing', 'inventory'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/billing/pos',
  },
  equipment_manager: {
    id: 'equipment_manager',
    label: 'Equipment & Inventory Manager',
    description: 'Equipment catalogue, maintenance, retail inventory, and procurement.',
    allowedGroups: ['overview', 'facilities', 'inventory'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: true,
    defaultRoute: '/facilities/equipment',
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    description: 'Invoices, expenses, supplier bills, compensation, and financial reports.',
    allowedGroups: ['overview', 'billing', 'workforce', 'inventory', 'intelligence'],
    canEditSettings: false,
    canApproveFinance: true,
    canManageData: false,
    canViewAllBranches: true,
    defaultRoute: '/billing/overview',
  },
  demo_member: {
    id: 'demo_member',
    label: 'Demo Gym Member',
    description: 'Restricted member view for own membership, sessions, classes, and payments.',
    allowedGroups: ['overview'],
    canEditSettings: false,
    canApproveFinance: false,
    canManageData: false,
    canViewAllBranches: false,
    defaultRoute: '/workspace',
  },
};

export const ROLE_LIST = Object.values(ROLES);
