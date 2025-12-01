import { Employee, Attendance, Bonus, Warehouse, InventoryItem, Expense, SalesRecord, LeaveRequest, PayrollRecord, Dish, DailyMenu, ProductDefinition, Supplier, TreasuryRecord } from '../types';

// Keys
const K_EMPLOYEES = 'cs_employees';
const K_ATTENDANCE = 'cs_attendance_v3';
const K_LEAVE_REQUESTS = 'cs_leave_requests';
const K_PAYROLL = 'cs_payroll_v3'; // Version bump for new fields
const K_BONUS = 'cs_bonus';
const K_WAREHOUSES = 'cs_warehouses';
const K_INVENTORY = 'cs_inventory';
const K_PRODUCT_DEFS = 'cs_product_defs';
const K_SUPPLIERS = 'cs_suppliers';
const K_EXPENSES = 'cs_expenses';
const K_SALES = 'cs_sales';
const K_DISHES = 'cs_dishes';
const K_DAILY_MENUS = 'cs_daily_menus';
const K_TREASURY = 'cs_treasury';

// Helpers
const get = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Storage error", e);
    return [];
  }
};

const set = <T>(key: string, data: T[]) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Initial Seed
export const initializeData = () => {
  // 1. MODULE NHÂN SỰ (5 Nhân viên)
  if (get(K_EMPLOYEES).length < 5) {
    set<Employee>(K_EMPLOYEES, [
      { id: '1', name: 'Trần Văn Quản (Admin)', username: 'admin', password: '123', role: 'admin', position: 'Quản lý' as any, baseSalary: 15000000, standardDays: 26, permissions: ['hr', 'timekeeping', 'payroll', 'cost', 'inventory', 'sales', 'menu', 'supplier', 'debt', 'report', 'treasury'], dob: '1990-01-01', address: 'Hà Nội', bankBin: '970422', bankNumber: '00019999', bankOwner: 'TRAN VAN QUAN' },
      { id: '2', name: 'Lê Thị Bếp (Chef)', username: 'chef', password: '123', role: 'staff', position: 'Đầu bếp' as any, baseSalary: 12000000, standardDays: 26, permissions: ['inventory', 'menu', 'cost'], dob: '1992-05-15', address: 'Hà Nội', bankBin: '970436', bankNumber: '00028888', bankOwner: 'LE THI BEP' },
      { id: '3', name: 'Nguyễn Văn Phục (Server)', username: 'server1', password: '123', role: 'staff', position: 'Phục vụ' as any, baseSalary: 7000000, standardDays: 26, permissions: ['sales', 'timekeeping'], dob: '1998-03-20', address: 'Đống Đa', bankBin: '970415', bankNumber: '00037777', bankOwner: 'NGUYEN VAN PHUC' },
      { id: '4', name: 'Phạm Thị Vụ (Server)', username: 'server2', password: '123', role: 'staff', position: 'Phục vụ' as any, baseSalary: 7000000, standardDays: 26, permissions: ['sales', 'timekeeping'], dob: '1999-07-12', address: 'Thanh Xuân', bankBin: '970418', bankNumber: '00046666', bankOwner: 'PHAM THI VU' },
      { id: '5', name: 'Hoàng Văn Tạp (Cleaner)', username: 'cleaner', password: '123', role: 'staff', position: 'Tạp vụ' as any, baseSalary: 6000000, standardDays: 26, permissions: ['timekeeping'], dob: '1985-11-30', address: 'Cầu Giấy', bankBin: '970405', bankNumber: '00055555', bankOwner: 'HOANG VAN TAP' },
    ]);
  }

  // 2. MODULE KHO & HÀNG HÓA
  // Warehouses
  if (get(K_WAREHOUSES).length === 0) {
    set<Warehouse>(K_WAREHOUSES, [
      { id: 'w1', name: 'Kho Bếp Chính', managerName: 'Lê Thị Bếp', managerId: '2' },
      { id: 'w2', name: 'Kho Đồ Khô & Gia Vị', managerName: 'Trần Văn Quản', managerId: '1' }
    ]);
  }
  // Definitions (5 Mẫu)
  if (get(K_PRODUCT_DEFS).length === 0) {
    set<ProductDefinition>(K_PRODUCT_DEFS, [
        { id: 'pd1', name: 'Gạo ST25', category: 'Gạo & Mì', unit: 'kg' },
        { id: 'pd2', name: 'Thịt Ba Chỉ Heo', category: 'Thịt & Cá', unit: 'kg' },
        { id: 'pd3', name: 'Dầu Ăn Cái Lân', category: 'Gia vị', unit: 'lít' },
        { id: 'pd4', name: 'Trứng Gà Ta', category: 'Thịt & Cá', unit: 'quả' },
        { id: 'pd5', name: 'Rau Muống', category: 'Rau củ', unit: 'bó' },
    ]);
  }
  // Inventory Stock (5 Items)
  if (get(K_INVENTORY).length === 0) {
      const now = new Date().toISOString();
      set<InventoryItem>(K_INVENTORY, [
          { id: 'inv1', warehouseId: 'w2', category: 'Gạo & Mì', name: 'Gạo ST25', unit: 'kg', quantity: 50, lastUpdated: now, minStockThreshold: 20, totalIn: 100, totalOut: 50 },
          { id: 'inv2', warehouseId: 'w1', category: 'Thịt & Cá', name: 'Thịt Ba Chỉ Heo', unit: 'kg', quantity: 5, lastUpdated: now, minStockThreshold: 10, totalIn: 20, totalOut: 15 },
          { id: 'inv3', warehouseId: 'w2', category: 'Gia vị', name: 'Dầu Ăn Cái Lân', unit: 'lít', quantity: 10, lastUpdated: now, minStockThreshold: 5, totalIn: 20, totalOut: 10 },
          { id: 'inv4', warehouseId: 'w1', category: 'Thịt & Cá', name: 'Trứng Gà Ta', unit: 'quả', quantity: 30, lastUpdated: now, minStockThreshold: 30, totalIn: 100, totalOut: 70 },
          { id: 'inv5', warehouseId: 'w1', category: 'Rau củ', name: 'Rau Muống', unit: 'bó', quantity: 2, lastUpdated: now, minStockThreshold: 5, totalIn: 20, totalOut: 18 },
      ]);
  }

  // 3. MODULE NHÀ CUNG CẤP (5 NCC)
  if (get(K_SUPPLIERS).length === 0) {
    set<Supplier>(K_SUPPLIERS, [
      { id: 'sup1', type: 'individual', name: 'Cô Bảy Rau Sạch', address: 'Chợ Đầu Mối', phone: '0909111222', ratingService: 5, ratingPrice: 4, bankBin: '970436', bankNumber: '11110000', bankOwner: 'NGUYEN THI BAY' },
      { id: 'sup2', type: 'business', companyName: 'Thực Phẩm CP', taxId: '0101234567', companyPhone: '0243999888', contactPerson: 'Anh Hùng', contactPhone: '0909222333', address: 'KCN Bắc Thăng Long', ratingService: 4, ratingPrice: 3, bankBin: '970422', bankNumber: '22220000', bankOwner: 'CP FOODS' },
      { id: 'sup3', type: 'individual', name: 'Chú Tư Gạo', address: 'Kho Gạo Hà Đông', phone: '0909333444', ratingService: 5, ratingPrice: 5, bankBin: '970415', bankNumber: '33330000', bankOwner: 'CHU VAN TU' },
      { id: 'sup4', type: 'business', companyName: 'Siêu Thị Gia Vị Metro', taxId: '0109876543', companyPhone: '0243777666', contactPerson: 'Chị Lan', contactPhone: '0909444555', address: 'Phạm Văn Đồng', ratingService: 3, ratingPrice: 4, bankBin: '970418', bankNumber: '44440000', bankOwner: 'METRO VN' },
      { id: 'sup5', type: 'individual', name: 'Gas Bình Minh', address: 'Cầu Giấy', phone: '0909555666', ratingService: 5, ratingPrice: 3, bankBin: '970405', bankNumber: '55550000', bankOwner: 'BINH MINH GAS' },
    ]);
  }

  // 4. MODULE CHI PHÍ (5 Giao dịch)
  if (get(K_EXPENSES).length === 0) {
      const today = new Date().toISOString();
      const yesterday = new Date(Date.now() - 86400000).toISOString();
      set<Expense>(K_EXPENSES, [
          { id: 'ex1', date: yesterday, type: 'input', warehouseId: 'w2', supplierId: 'sup3', category: 'Gạo & Mì', itemName: 'Gạo ST25', unit: 'kg', quantity: 100, totalAmount: 2000000, unitPrice: 20000, isPaid: true, paymentMethod: 'transfer' },
          { id: 'ex2', date: today, type: 'input', warehouseId: 'w1', supplierId: 'sup2', category: 'Thịt & Cá', itemName: 'Thịt Ba Chỉ Heo', unit: 'kg', quantity: 20, totalAmount: 2400000, unitPrice: 120000, isPaid: false }, // Công nợ
          { id: 'ex3', date: today, type: 'input', warehouseId: 'w1', supplierId: 'sup1', category: 'Rau củ', itemName: 'Rau Muống', unit: 'bó', quantity: 20, totalAmount: 100000, unitPrice: 5000, isPaid: true, paymentMethod: 'cash' },
          { id: 'ex4', date: yesterday, type: 'fixed', category: 'Điện', itemName: 'Tiền Điện T10', totalAmount: 3000000, isPaid: true, paymentMethod: 'transfer', note: 'Thanh toán tiền điện kỳ 1' },
          { id: 'ex5', date: today, type: 'fixed', category: 'Internet', itemName: 'Internet Viettel', totalAmount: 350000, isPaid: true, paymentMethod: 'transfer' },
      ]);
  }

  // 5. MODULE KINH DOANH / DOANH THU (5 Ngày)
  if (get(K_SALES).length === 0) {
      const d1 = new Date(); d1.setDate(d1.getDate() - 4);
      const d2 = new Date(); d2.setDate(d2.getDate() - 3);
      const d3 = new Date(); d3.setDate(d3.getDate() - 2);
      const d4 = new Date(); d4.setDate(d4.getDate() - 1);
      const d5 = new Date();
      
      set<SalesRecord>(K_SALES, [
          { id: 's1', date: d1.toISOString().split('T')[0], cash: 1500000, transfer: 2000000, totalRevenue: 3500000 },
          { id: 's2', date: d2.toISOString().split('T')[0], cash: 1800000, transfer: 2200000, totalRevenue: 4000000 },
          { id: 's3', date: d3.toISOString().split('T')[0], cash: 1200000, transfer: 1800000, totalRevenue: 3000000 },
          { id: 's4', date: d4.toISOString().split('T')[0], cash: 2000000, transfer: 2500000, totalRevenue: 4500000 },
          { id: 's5', date: d5.toISOString().split('T')[0], cash: 2200000, transfer: 3000000, totalRevenue: 5200000 },
      ]);
  }

  // Seed Dishes if empty
  if (get(K_DISHES).length === 0) {
    set<Dish>(K_DISHES, [
      { id: 'd1', name: 'Thịt kho tàu', category: 'Món chính' },
      { id: 'd2', name: 'Gà chiên mắm', category: 'Món chính' },
      { id: 'd3', name: 'Cá sốt cà chua', category: 'Món chính' },
      { id: 'd4', name: 'Đậu phụ sốt', category: 'Món phụ' },
      { id: 'd5', name: 'Trứng ốp la', category: 'Món phụ' },
      { id: 'd6', name: 'Rau muống luộc', category: 'Món rau' },
      { id: 'd7', name: 'Cải thìa xào', category: 'Món rau' },
      { id: 'd8', name: 'Canh cua mồng tơi', category: 'Món canh' },
      { id: 'd9', name: 'Canh chua cá lóc', category: 'Món canh' },
      { id: 'd10', name: 'Chuối', category: 'Tráng miệng' },
      { id: 'd11', name: 'Sữa chua', category: 'Tráng miệng' },
    ]);
  }

  // Initial Attendance
  if (get(K_ATTENDANCE).length === 0) {
      const today = new Date().toISOString().split('T')[0];
      const emps = get<Employee>(K_EMPLOYEES); 
      const atts = emps.map(e => ({ id: `att_${e.id}`, employeeId: e.id, date: today, status: 'present' as const }));
      set(K_ATTENDANCE, atts);
  }
};

// HR
export const getEmployees = () => get<Employee>(K_EMPLOYEES);
export const addEmployee = (emp: Employee) => set(K_EMPLOYEES, [...getEmployees(), emp]);
export const updateEmployee = (emp: Employee) => {
  const list = getEmployees().map(e => e.id === emp.id ? emp : e);
  set(K_EMPLOYEES, list);
};
export const deleteEmployee = (id: string) => {
  const list = getEmployees().filter(e => e.id !== id);
  set(K_EMPLOYEES, list);
};

// Attendance
export const getAttendance = () => get<Attendance>(K_ATTENDANCE);
export const saveAttendance = (record: Attendance) => {
  const current = getAttendance();
  // Remove existing for same day/emp to replace
  const filtered = current.filter(r => !(r.date === record.date && r.employeeId === record.employeeId));
  set(K_ATTENDANCE, [...filtered, record]);
};
export const deleteAttendance = (employeeId: string, date: string) => {
  const current = getAttendance();
  set(K_ATTENDANCE, current.filter(r => !(r.employeeId === employeeId && r.date === date)));
}

// Leave Requests
export const getLeaveRequests = () => get<LeaveRequest>(K_LEAVE_REQUESTS);
export const addLeaveRequest = (req: LeaveRequest) => set(K_LEAVE_REQUESTS, [...getLeaveRequests(), req]);
export const updateLeaveRequest = (req: LeaveRequest) => {
  const list = getLeaveRequests().map(r => r.id === req.id ? req : r);
  set(K_LEAVE_REQUESTS, list);
};

// Payroll
export const getPayroll = () => get<PayrollRecord>(K_PAYROLL);
export const savePayroll = (record: PayrollRecord) => {
  const current = getPayroll();
  // Replace if exists for month/emp
  const filtered = current.filter(p => !(p.month === record.month && p.employeeId === record.employeeId));
  set(K_PAYROLL, [...filtered, record]);
};

// Others
export const getBonuses = () => get<Bonus>(K_BONUS);
export const addBonus = (bonus: Bonus) => set(K_BONUS, [...getBonuses(), bonus]);
export const getWarehouses = () => get<Warehouse>(K_WAREHOUSES);
export const addWarehouse = (wh: Warehouse) => set(K_WAREHOUSES, [...getWarehouses(), wh]);
export const updateWarehouse = (wh: Warehouse) => {
  const list = getWarehouses().map(w => w.id === wh.id ? wh : w);
  set(K_WAREHOUSES, list);
};

// Products & Suppliers
export const getProductDefinitions = () => get<ProductDefinition>(K_PRODUCT_DEFS);
export const addProductDefinition = (def: ProductDefinition) => set(K_PRODUCT_DEFS, [...getProductDefinitions(), def]);
export const deleteProductDefinition = (id: string) => {
    set(K_PRODUCT_DEFS, getProductDefinitions().filter(d => d.id !== id));
};

export const getSuppliers = () => get<Supplier>(K_SUPPLIERS);
export const addSupplier = (s: Supplier) => set(K_SUPPLIERS, [...getSuppliers(), s]);
export const updateSupplier = (s: Supplier) => {
    const list = getSuppliers().map(sup => sup.id === s.id ? s : sup);
    set(K_SUPPLIERS, list);
};
export const deleteSupplier = (id: string) => {
    set(K_SUPPLIERS, getSuppliers().filter(s => s.id !== id));
};

export const getInventory = () => get<InventoryItem>(K_INVENTORY);
export const updateInventory = (warehouseId: string, category: string, name: string, unit: string, quantityChange: number) => {
  const items = getInventory();
  const existingIndex = items.findIndex(i => i.warehouseId === warehouseId && i.name === name && i.unit === unit);
  
  if (existingIndex >= 0) {
    const item = items[existingIndex];
    item.quantity += quantityChange;
    item.lastUpdated = new Date().toISOString();
    
    // Update Stats
    if (quantityChange > 0) {
        item.totalIn = (item.totalIn || 0) + quantityChange;
    } else {
        item.totalOut = (item.totalOut || 0) + Math.abs(quantityChange);
    }
    
    items[existingIndex] = item;
  } else {
    // New Item
    items.push({ 
        id: Date.now().toString(), 
        warehouseId, 
        category, 
        name, 
        unit, 
        quantity: quantityChange, 
        lastUpdated: new Date().toISOString(),
        totalIn: quantityChange > 0 ? quantityChange : 0,
        totalOut: quantityChange < 0 ? Math.abs(quantityChange) : 0,
        minStockThreshold: 5 // Default threshold
    });
  }
  set(K_INVENTORY, items);
};

export const updateItemThreshold = (itemId: string, threshold: number) => {
    const items = getInventory();
    const idx = items.findIndex(i => i.id === itemId);
    if (idx >= 0) {
        items[idx].minStockThreshold = threshold;
        set(K_INVENTORY, items);
    }
}

export const getExpenses = () => get<Expense>(K_EXPENSES);
export const addExpense = (expense: Expense) => {
  set(K_EXPENSES, [...getExpenses(), expense]);
  // Only update inventory if it's an input expense
  if (!expense.type || expense.type === 'input') {
      if (expense.warehouseId && expense.unit && expense.quantity) {
          updateInventory(expense.warehouseId, expense.category, expense.itemName, expense.unit, expense.quantity);
      }
  }
};
export const updateExpense = (expense: Expense) => {
  const list = getExpenses().map(e => e.id === expense.id ? expense : e);
  set(K_EXPENSES, list);
};
export const stockOut = (warehouseId: string, itemName: string, unit: string, quantity: number) => {
   updateInventory(warehouseId, '', itemName, unit, -quantity);
};
export const getSales = () => get<SalesRecord>(K_SALES);
export const addSalesRecord = (record: SalesRecord) => set(K_SALES, [...getSales(), record]);

// Menu & Dishes
export const getDishes = () => get<Dish>(K_DISHES);
export const addDish = (dish: Dish) => set(K_DISHES, [...getDishes(), dish]);
export const updateDish = (dish: Dish) => {
  const list = getDishes().map(d => d.id === dish.id ? dish : d);
  set(K_DISHES, list);
};
export const deleteDish = (id: string) => {
  set(K_DISHES, getDishes().filter(d => d.id !== id));
};

export const getDailyMenus = () => get<DailyMenu>(K_DAILY_MENUS);
export const getMenuByDate = (date: string) => getDailyMenus().find(m => m.date === date);

export const saveDailyMenu = (menu: DailyMenu) => {
  let current = getDailyMenus();
  // Remove existing menu for this specific date if it exists
  current = current.filter(m => m.date !== menu.date);
  
  // Add the new/updated menu
  current.push(menu);
  
  // Sort by date descending (newest first)
  current.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  // Enforce 30-day limit: Keep only the top 30 most recent
  if (current.length > 30) {
    current = current.slice(0, 30);
  }
  
  set(K_DAILY_MENUS, current);
};

// Treasury
export const getTreasury = () => get<TreasuryRecord>(K_TREASURY);
export const saveTreasury = (record: TreasuryRecord) => {
    const current = getTreasury();
    const filtered = current.filter(t => t.month !== record.month);
    set(K_TREASURY, [...filtered, { ...record, updatedAt: new Date().toISOString() }]);
};
export const getTreasuryByMonth = (month: string) => {
    return getTreasury().find(t => t.month === month);
};