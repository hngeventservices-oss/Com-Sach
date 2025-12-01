export enum Position {
  MANAGER = 'Quản lý',
  CHEF = 'Đầu bếp',
  SERVER = 'Phục vụ',
  CLEANER = 'Tạp vụ'
}

export type Role = 'admin' | 'staff';

// Permissions keys
export type Permission = 'hr' | 'timekeeping' | 'payroll' | 'cost' | 'inventory' | 'sales' | 'menu' | 'supplier' | 'debt' | 'report' | 'treasury';

export interface Employee {
  id: string;
  name: string;
  username: string;
  password?: string;
  role: Role;
  position: Position;
  baseSalary: number; 
  standardDays: number;
  // New Fields
  dob?: string; // YYYY-MM-DD
  address?: string;
  idCard?: string; // CCCD
  idCardDate?: string; // Ngày cấp
  permissions: Permission[];
  // Payment Config
  bankBin?: string; // VietQR Bank ID (e.g., 970422 for MB)
  bankNumber?: string;
  bankOwner?: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'leave'; // leave = nghỉ phép (đã duyệt)
  note?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  date: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  workedDays: number;
  baseSalarySnapshot: number; // Store base salary at time of generation
  bonus: number;
  bonusReason?: string; // New field
  penalty: number;
  penaltyReason?: string; // New field
  totalSalary: number;
  status: 'draft' | 'published' | 'confirmed' | 'disputed' | 'payment_pending' | 'paid';
  disputeReason?: string;
  // Payment Proof
  proofImage?: string; // Base64
  paymentDate?: string; // ISO String
}

export interface Bonus {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  amount: number;
  reason: string;
}

export interface Warehouse {
  id: string;
  name: string;
  managerName: string;
  managerId: string; // Added managerId to link with Employee
}

export interface InventoryItem {
  id: string;
  warehouseId: string;
  category: string;
  name: string;
  unit: string;
  quantity: number;
  lastUpdated: string;
  // New fields for professional management
  totalIn?: number; // Tổng nhập tích lũy
  totalOut?: number; // Tổng xuất tích lũy
  minStockThreshold?: number; // Mức báo động
}

export interface ProductDefinition {
  id: string;
  name: string;
  category: string;
  unit: string;
}

export interface Supplier {
  id: string;
  type: 'individual' | 'business';
  
  // Common
  address: string;
  
  // Individual
  name?: string;
  idCard?: string; // CCCD
  idCardDate?: string;
  phone?: string;

  // Business
  companyName?: string;
  taxId?: string; // MST
  companyPhone?: string;
  contactPerson?: string;
  contactPhone?: string;

  // Ratings
  ratingService: number; // 1-5
  ratingPrice: number; // 1-5

  // Payment Info (New)
  bankBin?: string;
  bankName?: string;
  bankNumber?: string;
  bankOwner?: string;
}

export type ExpenseType = 'input' | 'fixed';
export type PaymentMethod = 'cash' | 'transfer';

export interface Expense {
  id: string;
  date: string;
  type?: ExpenseType; // New field to distinguish input vs fixed
  // Input Fields
  warehouseId?: string;
  supplierId?: string; // Linked Supplier
  category: string;
  itemName: string;
  unit?: string;
  quantity?: number;
  // Common
  totalAmount: number;
  unitPrice?: number;
  isPaid: boolean; // Payment Status
  paymentMethod?: PaymentMethod; // 'cash' | 'transfer'
  proofImage?: string; // Base64 image of receipt
  note?: string; // Description for fixed costs
}

export interface SalesRecord {
  id: string;
  date: string;
  cash: number;
  transfer: number;
  totalRevenue: number;
  note?: string;
}

export interface TreasuryRecord {
    month: string; // YYYY-MM
    startCash: number; // Số dư đầu kỳ tiền mặt
    startBank: number; // Số dư đầu kỳ ngân hàng
    updatedAt?: string;
}

// --- MENU MODULE TYPES ---
export type DishCategory = 'Món chính' | 'Món phụ' | 'Món rau' | 'Món canh' | 'Tráng miệng';

export const DISH_CATEGORIES: DishCategory[] = [
  'Món chính', 'Món phụ', 'Món rau', 'Món canh', 'Tráng miệng'
];

export interface Dish {
  id: string;
  name: string;
  category: DishCategory;
}

export interface DailyMenu {
  date: string; // YYYY-MM-DD (Key)
  dishIds: string[];
  published?: boolean;
}

export const ITEM_CATEGORIES = [
  'Thịt & Cá',
  'Rau củ',
  'Gia vị',
  'Gạo & Mì',
  'Đồ uống',
  'Vật dụng khác'
];

export const FIXED_COST_CATEGORIES = [
    'Chi phí Mặt bằng',
    'Điện',
    'Nước',
    'Internet',
    'Vệ sinh & Rác thải',
    'Marketing',
    'Bảo trì thiết bị',
    'Khác'
];

// Shared Bank List
export const BANKS = [
  { bin: '970422', name: 'MB Bank' },
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970416', name: 'ACB' },
  { bin: '970451', name: 'Sacombank' },
];