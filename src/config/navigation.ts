export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: 'LayoutDashboard',
    items: [
      { label: 'Performance Dashboard', path: '/dashboard', icon: 'Activity' },
      { label: 'Live Gym Floor', path: '/gym-floor', icon: 'Radio' },
      { label: "Today's Schedule", path: '/today-schedule', icon: 'CalendarClock' },
      { label: 'My Workspace', path: '/workspace', icon: 'Briefcase' },
    ],
  },
  {
    id: 'sales',
    label: 'Sales & Memberships',
    icon: 'Users',
    items: [
      { label: 'Enquiries', path: '/sales/enquiries', icon: 'UserPlus' },
      { label: 'Trial Visits', path: '/sales/trials', icon: 'Ticket' },
      { label: 'Sales Pipeline', path: '/sales/pipeline', icon: 'Kanban' },
      { label: 'Members', path: '/members', icon: 'Users' },
      { label: 'Membership Plans', path: '/memberships/plans', icon: 'Layers' },
      { label: 'New Membership', path: '/memberships/new', icon: 'PlusCircle' },
      { label: 'Renewals', path: '/memberships/renewals', icon: 'RefreshCw' },
      { label: 'Membership Changes', path: '/memberships/changes', icon: 'ArrowLeftRight' },
      { label: 'Frozen Memberships', path: '/memberships/frozen', icon: 'Snowflake' },
      { label: 'Expired Memberships', path: '/memberships/expired', icon: 'Clock' },
      { label: 'Family Memberships', path: '/memberships/family', icon: 'UsersRound' },
      { label: 'Referrals', path: '/sales/referrals', icon: 'Gift' },
    ],
  },
  {
    id: 'access',
    label: 'Attendance & Access',
    icon: 'ScanLine',
    items: [
      { label: 'Member Check-In', path: '/attendance/check-in', icon: 'LogIn' },
      { label: 'Member Check-Out', path: '/attendance/check-out', icon: 'LogOut' },
      { label: 'Attendance Register', path: '/attendance/register', icon: 'ClipboardList' },
      { label: 'Digital Membership Cards', path: '/attendance/cards', icon: 'CreditCard' },
      { label: 'Occupancy History', path: '/attendance/occupancy', icon: 'BarChart3' },
      { label: 'Access Exceptions', path: '/attendance/exceptions', icon: 'ShieldAlert' },
    ],
  },
  {
    id: 'fitness',
    label: 'Fitness Management',
    icon: 'Dumbbell',
    items: [
      { label: 'Exercise Catalogue', path: '/fitness/exercises', icon: 'BookOpen' },
      { label: 'Workout Templates', path: '/fitness/templates', icon: 'FileText' },
      { label: 'Member Workout Plans', path: '/fitness/workouts', icon: 'ClipboardCheck' },
      { label: 'Workout Logs', path: '/fitness/logs', icon: 'History' },
      { label: 'Fitness Goals', path: '/fitness/goals', icon: 'Target' },
      { label: 'Progress Records', path: '/fitness/progress', icon: 'TrendingUp' },
      { label: 'Fitness Challenges', path: '/fitness/challenges', icon: 'Trophy' },
    ],
  },
  {
    id: 'pt',
    label: 'Personal Training',
    icon: 'UserCheck',
    items: [
      { label: 'Personal Trainers', path: '/personal-training/trainers', icon: 'UserCheck' },
      { label: 'PT Packages', path: '/personal-training/packages', icon: 'Package' },
      { label: 'PT Session Wallets', path: '/personal-training/wallets', icon: 'Wallet' },
      { label: 'Trainer Appointments', path: '/personal-training/appointments', icon: 'CalendarCheck' },
      { label: 'Training Schedule', path: '/personal-training/schedule', icon: 'CalendarDays' },
      { label: 'Session Completion', path: '/personal-training/sessions', icon: 'CheckCircle2' },
      { label: 'Trainer Performance', path: '/personal-training/performance', icon: 'Award' },
    ],
  },
  {
    id: 'classes',
    label: 'Group Classes',
    icon: 'CalendarRange',
    items: [
      { label: 'Fitness Class Catalogue', path: '/classes/catalogue', icon: 'LayoutGrid' },
      { label: 'Class Timetable', path: '/classes/timetable', icon: 'CalendarRange' },
      { label: 'Class Reservations', path: '/classes/reservations', icon: 'BookmarkCheck' },
      { label: 'Waiting Lists', path: '/classes/waitlist', icon: 'ListOrdered' },
      { label: 'Class Attendance', path: '/classes/attendance', icon: 'UserSquare2' },
    ],
  },
  {
    id: 'facilities',
    label: 'Gym Facilities',
    icon: 'Building2',
    items: [
      { label: 'Branches', path: '/facilities/branches', icon: 'Building2' },
      { label: 'Workout Zones', path: '/facilities/zones', icon: 'MapPin' },
      { label: 'Equipment Inventory', path: '/facilities/equipment', icon: 'Wrench' },
      { label: 'Equipment Maintenance', path: '/equipment/maintenance', icon: 'Hammer' },
      { label: 'Lockers', path: '/facilities/lockers', icon: 'Lock' },
      { label: 'Cleaning & Facility Tasks', path: '/facilities/cleaning', icon: 'Sparkles' },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce',
    icon: 'IdCard',
    items: [
      { label: 'Employees', path: '/workforce/employees', icon: 'Users' },
      { label: 'Skills', path: '/workforce/skills', icon: 'BadgeCheck' },
      { label: 'Staff Scheduling', path: '/workforce/shifts', icon: 'Calendar' },
      { label: 'Attendance', path: '/workforce/attendance', icon: 'UserCheck' },
      { label: 'Leave', path: '/workforce/leave', icon: 'CalendarOff' },
      { label: 'Staff Commissions', path: '/workforce/commissions', icon: 'Percent' },
      { label: 'Compensation Records', path: '/workforce/compensation', icon: 'Banknote' },
    ],
  },
  {
    id: 'billing',
    label: 'Billing & Finance',
    icon: 'Receipt',
    items: [
      { label: 'Membership Invoices', path: '/billing/invoices', icon: 'Receipt' },
      { label: 'PT Invoices', path: '/billing/pt-invoices', icon: 'FileSpreadsheet' },
      { label: 'Point of Sale', path: '/billing/pos', icon: 'ShoppingCart' },
      { label: 'Customer Payments', path: '/billing/payments', icon: 'IndianRupee' },
      { label: 'Advances', path: '/billing/advances', icon: 'Coins' },
      { label: 'Refunds', path: '/billing/refunds', icon: 'RotateCcw' },
      { label: 'Discounts', path: '/billing/discounts', icon: 'Tag' },
      { label: 'Daily Cash Closing', path: '/billing/cash-closing', icon: 'Calculator' },
      { label: 'Expenses', path: '/billing/expenses', icon: 'TrendingDown' },
      { label: 'Supplier Bills', path: '/billing/supplier-bills', icon: 'FileText' },
      { label: 'Supplier Payments', path: '/billing/supplier-payments', icon: 'ArrowUpRight' },
      { label: 'Cashbook', path: '/billing/cashbook', icon: 'BookMarked' },
      { label: 'Financial Overview', path: '/billing/overview', icon: 'PieChart' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory & Procurement',
    icon: 'Boxes',
    items: [
      { label: 'Retail Products', path: '/inventory/products', icon: 'ShoppingBag' },
      { label: 'Product Inventory', path: '/inventory/stock', icon: 'Boxes' },
      { label: 'Consumables', path: '/inventory/consumables', icon: 'FlaskConical' },
      { label: 'Batch & Expiry Tracking', path: '/inventory/batches', icon: 'CalendarX' },
      { label: 'Suppliers', path: '/inventory/suppliers', icon: 'Truck' },
      { label: 'Purchase Orders', path: '/inventory/purchase-orders', icon: 'FilePlus' },
      { label: 'Goods Receipts', path: '/inventory/goods-receipts', icon: 'PackageCheck' },
      { label: 'Stock Transfers', path: '/inventory/transfers', icon: 'ArrowLeftRight' },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    icon: 'BarChart4',
    items: [
      { label: 'Membership Analytics', path: '/analytics/memberships', icon: 'LineChart' },
      { label: 'Fitness Engagement', path: '/analytics/engagement', icon: 'Flame' },
      { label: 'Trainer Analytics', path: '/analytics/trainers', icon: 'Gauge' },
      { label: 'Branch Performance', path: '/analytics/branches', icon: 'Building' },
      { label: 'Reports', path: '/reports', icon: 'FileBarChart' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    icon: 'Settings',
    items: [
      { label: 'Notifications', path: '/notifications', icon: 'Bell' },
      { label: 'Documents', path: '/documents', icon: 'FolderArchive' },
      { label: 'Activity History', path: '/activity', icon: 'ScrollText' },
      { label: 'Settings', path: '/settings', icon: 'Settings' },
      { label: 'Help and About', path: '/about', icon: 'HelpCircle' },
    ],
  },
];

export const QUICK_CREATE_ITEMS = [
  { label: 'New Member', path: '/members?action=new', icon: 'UserPlus' },
  { label: 'New Enquiry', path: '/sales/enquiries?action=new', icon: 'MessageSquarePlus' },
  { label: 'Record Trial Visit', path: '/sales/trials?action=new', icon: 'Ticket' },
  { label: 'Sell Membership', path: '/memberships/new', icon: 'CreditCard' },
  { label: 'Renew Membership', path: '/memberships/renewals', icon: 'RefreshCw' },
  { label: 'Member Check-In', path: '/attendance/check-in', icon: 'LogIn' },
  { label: 'Book Personal Training', path: '/personal-training/schedule?action=new', icon: 'CalendarPlus' },
  { label: 'Create Fitness Class', path: '/classes/catalogue?action=new', icon: 'LayoutGrid' },
  { label: 'Add Trainer', path: '/personal-training/trainers?action=new', icon: 'UserCheck' },
  { label: 'Create Invoice', path: '/billing/invoices?action=new', icon: 'Receipt' },
  { label: 'Record Payment', path: '/billing/payments?action=new', icon: 'IndianRupee' },
  { label: 'Record Expense', path: '/billing/expenses?action=new', icon: 'TrendingDown' },
];
