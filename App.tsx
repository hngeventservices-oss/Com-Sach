import React, { useState, useEffect } from 'react';
import HRManager from './components/HRManager';
import TimekeepingManager from './components/TimekeepingManager';
import PayrollManager from './components/PayrollManager';
import InventoryManager from './components/InventoryManager';
import CostManager from './components/CostManager';
import SalesManager from './components/SalesManager';
import MenuManager from './components/MenuManager';
import SupplierManager from './components/SupplierManager';
import DebtManager from './components/DebtManager';
import BusinessReport from './components/BusinessReport';
import TreasuryManager from './components/TreasuryManager';
import Login from './components/Login';
import { initializeData, getExpenses, getPayroll } from './services/storageService';
import { Employee, Permission } from './types';
import { LayoutDashboard, Users, ShoppingCart, Package, TrendingUp, LogOut, Calendar, DollarSign, Gift, Utensils, Truck, Wallet, BellRing, ArrowRight, X, PieChart, CheckCircle, BarChart3, Briefcase, Archive, CreditCard } from 'lucide-react';

const App: React.FC = () => {
  const [activeModule, setActiveModule] = useState<string>('dashboard');
  // Add navigation params state to pass data between modules
  const [navParams, setNavParams] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<Employee | null>(null);
  
  // Notification State
  const [showReminder, setShowReminder] = useState(false);
  const [unpaidCount, setUnpaidCount] = useState(0); // Admin: Debts
  const [unpaidPayrollCount, setUnpaidPayrollCount] = useState(0); // Admin: Salaries to pay
  const [pendingConfirmCount, setPendingConfirmCount] = useState(0); // Staff: Salaries to confirm
  
  const [initialSupplierId, setInitialSupplierId] = useState<string | undefined>(undefined);

  useEffect(() => {
    initializeData();
  }, []);

  useEffect(() => {
    if (currentUser) {
        checkReminders();
    }
  }, [currentUser, activeModule]); // Re-check when module changes (e.g. after payment)

  // Custom Navigation function
  const handleNavigate = (module: string, params?: any) => {
      setActiveModule(module);
      if (params) {
          setNavParams(params);
      } else {
          setNavParams(null);
      }
  };

  const checkReminders = () => {
      const expenses = getExpenses();
      const payrolls = getPayroll();

      // 1. Admin/Manager Checks
      if (currentUser?.role === 'admin' || currentUser?.permissions.includes('debt')) {
          const debtCount = expenses.filter(e => !e.isPaid).length;
          setUnpaidCount(debtCount);
      }
      
      if (currentUser?.role === 'admin' || currentUser?.permissions.includes('payroll')) {
          const payrollCount = payrolls.filter(p => p.status === 'payment_pending').length;
          setUnpaidPayrollCount(payrollCount);
      }

      // 2. Staff Checks (Pending Confirmation)
      // Check ALL records for this user that are 'published' regardless of month
      const myPendingConfirms = payrolls.filter(p => p.employeeId === currentUser?.id && p.status === 'published').length;
      setPendingConfirmCount(myPendingConfirms);

      // Show reminder logic
      const hasAdminTasks = (unpaidCount > 0 || unpaidPayrollCount > 0) && (currentUser?.role === 'admin');
      const hasStaffTasks = myPendingConfirms > 0;

      if ((hasAdminTasks || hasStaffTasks) && activeModule === 'dashboard') {
          setShowReminder(true);
      } else {
          setShowReminder(false);
      }
  };

  const handlePayDebtNow = () => {
      setShowReminder(false);
      setInitialSupplierId(undefined); // Reset specific ID
      setActiveModule('debt');
  };

  const handlePayPayrollNow = () => {
      setShowReminder(false);
      setActiveModule('payroll');
  };

  const handleConfirmPayrollNow = () => {
      setShowReminder(false);
      setActiveModule('payroll');
  }

  if (!currentUser) {
    return <Login onLogin={setCurrentUser} />;
  }

  const hasPermission = (perm: Permission) => {
    return currentUser.role === 'admin' || (currentUser.permissions && currentUser.permissions.includes(perm));
  };

  const renderContent = () => {
    switch (activeModule) {
      // HR
      case 'hr': return <HRManager />;
      case 'timekeeping': return <TimekeepingManager currentUser={currentUser} initialParams={navParams} />;
      case 'payroll': return <PayrollManager currentUser={currentUser} onNavigate={handleNavigate} />;
      
      // Business
      case 'report': return <BusinessReport />;
      case 'treasury': return <TreasuryManager />;
      case 'debt': return <DebtManager initialSupplierId={initialSupplierId} />;
      case 'sales': return <SalesManager />;
      case 'cost': return <CostManager />; // Cost is often associated with business expense

      // Goods
      case 'supplier': return <SupplierManager currentUser={currentUser} />;
      case 'inventory': return <InventoryManager currentUser={currentUser} />;
      case 'menu': return <MenuManager currentUser={currentUser} />;

      case 'dashboard':
      default:
        return <Dashboard setActive={setActiveModule} user={currentUser} hasPermission={hasPermission} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-100 print:bg-white print:block">
      {/* Sidebar - Hidden on Print */}
      <aside className="w-64 bg-white shadow-lg flex flex-col fixed h-full z-10 hidden md:flex print:hidden overflow-hidden">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-green-700">CƠM SẠCH <span className="text-gray-500 text-sm block font-normal">Manager Pro</span></h1>
        </div>
        
        {/* User Info */}
        <div className="px-6 py-4 bg-green-50 flex items-center gap-3 border-b">
           <div className="w-10 h-10 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold">
             {currentUser.name.charAt(0)}
           </div>
           <div>
             <p className="text-sm font-bold text-gray-800 truncate w-32">{currentUser.name}</p>
             <p className="text-xs text-gray-500 capitalize">{currentUser.role}</p>
           </div>
        </div>

        <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
          {/* Dashboard */}
          <NavItem 
            icon={<LayoutDashboard size={20}/>} 
            label="Trang chủ" 
            active={activeModule === 'dashboard'} 
            onClick={() => setActiveModule('dashboard')} 
            isMain
          />

          {/* Group: KINH DOANH */}
          <div>
              <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Kinh Doanh</p>
              <div className="space-y-1">
                  {hasPermission('report') && <NavItem icon={<PieChart size={18}/>} label="Báo cáo KD" active={activeModule === 'report'} onClick={() => setActiveModule('report')} />}
                  {hasPermission('treasury') && <NavItem icon={<Wallet size={18}/>} label="Ngân Quỹ (Ví)" active={activeModule === 'treasury'} onClick={() => setActiveModule('treasury')} />}
                  {hasPermission('debt') && <NavItem icon={<CreditCard size={18}/>} label="Công nợ NCC" active={activeModule === 'debt'} onClick={() => setActiveModule('debt')} />}
                  {hasPermission('sales') && <NavItem icon={<TrendingUp size={18}/>} label="Doanh thu" active={activeModule === 'sales'} onClick={() => setActiveModule('sales')} />}
                  {hasPermission('cost') && <NavItem icon={<ShoppingCart size={18}/>} label="Chi phí" active={activeModule === 'cost'} onClick={() => setActiveModule('cost')} />}
              </div>
          </div>

          {/* Group: NHÂN SỰ */}
          <div>
              <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Nhân Sự</p>
              <div className="space-y-1">
                  {hasPermission('hr') && <NavItem icon={<Users size={18}/>} label="Hồ sơ nhân sự" active={activeModule === 'hr'} onClick={() => setActiveModule('hr')} />}
                  {hasPermission('timekeeping') && <NavItem icon={<Calendar size={18}/>} label="Chấm công" active={activeModule === 'timekeeping'} onClick={() => setActiveModule('timekeeping')} />}
                  {hasPermission('payroll') && <NavItem icon={<DollarSign size={18}/>} label="Bảng lương" active={activeModule === 'payroll'} onClick={() => setActiveModule('payroll')} />}
              </div>
          </div>

          {/* Group: HÀNG HÓA */}
          <div>
              <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Hàng Hóa</p>
              <div className="space-y-1">
                  {hasPermission('supplier') && <NavItem icon={<Truck size={18}/>} label="Nhà Cung Cấp" active={activeModule === 'supplier'} onClick={() => setActiveModule('supplier')} />}
                  {hasPermission('inventory') && <NavItem icon={<Package size={18}/>} label="Kho (Tồn)" active={activeModule === 'inventory'} onClick={() => setActiveModule('inventory')} />}
                  {hasPermission('menu') && <NavItem icon={<Utensils size={18}/>} label="Thực đơn" active={activeModule === 'menu'} onClick={() => setActiveModule('menu')} />}
              </div>
          </div>

        </nav>
        <div className="p-4 border-t">
          <button 
            onClick={() => setCurrentUser(null)} 
            className="flex items-center gap-2 text-red-500 hover:text-red-700 text-sm font-medium w-full"
          >
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Mobile Header - Hidden on Print */}
      <div className="md:hidden fixed top-0 w-full bg-white shadow p-4 z-20 flex justify-between items-center print:hidden">
         <span className="font-bold text-green-700">CƠM SẠCH PRO</span>
         <div className="flex items-center gap-4">
            <span className="text-sm font-medium">{currentUser.name}</span>
            <button className="text-gray-600" onClick={() => setActiveModule('dashboard')}>Menu</button>
         </div>
      </div>

      {/* Main Content - Reset margins on Print */}
      {/* ADDED print:overflow-visible print:h-auto to fix print cut-off issues */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 mt-12 md:mt-0 overflow-y-auto print:ml-0 print:p-0 print:overflow-visible print:h-auto relative">
        <div className="max-w-6xl mx-auto print:max-w-none">
          {renderContent()}
        </div>

        {/* Global Reminder Popup */}
        {showReminder && (
            <div className="fixed bottom-6 right-6 bg-white border border-red-200 rounded-lg shadow-2xl p-4 w-80 animate-in slide-in-from-bottom-5 z-50 print:hidden">
                 <div className="flex justify-between items-start mb-3">
                     <h3 className="font-bold text-red-600 flex items-center gap-2">
                         <BellRing className="w-5 h-5 fill-red-100 animate-pulse"/> Thông báo quan trọng
                     </h3>
                     <button onClick={() => setShowReminder(false)} className="text-gray-400 hover:text-gray-600"><X size={16}/></button>
                 </div>
                 
                 <div className="space-y-3">
                     {/* STAFF: Pending Confirmation */}
                     {pendingConfirmCount > 0 && (
                         <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
                             <p className="text-sm font-semibold text-gray-700 mb-1">Xác nhận Bảng lương</p>
                             <p className="text-xs text-gray-600 mb-2">Bạn có {pendingConfirmCount} bảng lương cần kiểm tra và xác nhận.</p>
                             <button 
                                onClick={handleConfirmPayrollNow}
                                className="w-full bg-yellow-600 text-white py-1.5 rounded text-xs font-bold hover:bg-yellow-700 flex justify-center items-center gap-1"
                             >
                                 Kiểm tra ngay <ArrowRight size={12}/>
                             </button>
                         </div>
                     )}

                     {/* ADMIN: Unpaid Debt */}
                     {unpaidCount > 0 && currentUser.role === 'admin' && (
                         <div className="bg-red-50 p-3 rounded-md border border-red-200">
                             <p className="text-sm font-semibold text-gray-700 mb-1">Công nợ Nhà Cung Cấp</p>
                             <p className="text-xs text-gray-600 mb-2">Có {unpaidCount} phiếu nhập chưa thanh toán.</p>
                             <button 
                                onClick={handlePayDebtNow}
                                className="w-full bg-red-600 text-white py-1.5 rounded text-xs font-bold hover:bg-red-700 flex justify-center items-center gap-1"
                             >
                                 Thanh toán <ArrowRight size={12}/>
                             </button>
                         </div>
                     )}

                     {/* ADMIN: Unpaid Payroll */}
                     {unpaidPayrollCount > 0 && currentUser.role === 'admin' && (
                         <div className="bg-purple-50 p-3 rounded-md border border-purple-200">
                             <p className="text-sm font-semibold text-gray-700 mb-1">Thanh toán Lương NV</p>
                             <p className="text-xs text-gray-600 mb-2">Có {unpaidPayrollCount} nhân viên chờ nhận lương.</p>
                             <button 
                                onClick={handlePayPayrollNow}
                                className="w-full bg-purple-600 text-white py-1.5 rounded text-xs font-bold hover:bg-purple-700 flex justify-center items-center gap-1"
                             >
                                 Chi lương <ArrowRight size={12}/>
                             </button>
                         </div>
                     )}
                 </div>
            </div>
        )}
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, active, onClick, isMain }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, isMain?: boolean }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors text-sm ${
        active 
        ? 'bg-green-50 text-green-700 font-semibold' 
        : 'text-gray-600 hover:bg-gray-50'
    } ${isMain ? 'font-bold text-base py-3' : ''}`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const Dashboard = ({ setActive, user, hasPermission }: { setActive: (m: any) => void, user: Employee, hasPermission: (p: Permission) => boolean }) => {
  const isBirthday = () => {
    if (!user.dob) return false;
    const today = new Date();
    const dob = new Date(user.dob);
    return today.getDate() === dob.getDate() && today.getMonth() === dob.getMonth();
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">Trang chủ</h2>
          <p className="text-xl mb-2">Xin chào, {user.name}!</p>
          <p className="opacity-90 mb-4">
             Hệ thống quản lý Cơm Sạch Manager Pro.
          </p>
          {isBirthday() && (
             <div className="bg-white/20 p-4 rounded-lg flex items-center gap-3 animate-bounce">
                <Gift className="w-8 h-8 text-yellow-300" />
                <span className="font-bold text-lg">🎉 Chúc mừng sinh nhật! Chúc bạn tuổi mới nhiều thành công! 🎂</span>
             </div>
          )}
        </div>
      </div>

      {/* QUICK ACCESS GRID */}
      <h3 className="font-bold text-gray-600 uppercase text-sm mt-8">Truy cập nhanh</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {hasPermission('report') && <DashboardCard title="Báo cáo KD" desc="Phân tích & AI" icon={<BarChart3 className="w-8 h-8 text-indigo-500"/>} onClick={() => setActive('report')} />}
        {hasPermission('treasury') && <DashboardCard title="Ngân Quỹ" desc="Quản lý Ví" icon={<Wallet className="w-8 h-8 text-emerald-500"/>} onClick={() => setActive('treasury')} />}
        {hasPermission('cost') && <DashboardCard title="Chi phí" desc="Nhập hàng" icon={<ShoppingCart className="w-8 h-8 text-orange-500"/>} onClick={() => setActive('cost')} />}
        {hasPermission('inventory') && <DashboardCard title="Kho (Tồn)" desc="Kiểm kê" icon={<Package className="w-8 h-8 text-purple-500"/>} onClick={() => setActive('inventory')} />}
        {hasPermission('timekeeping') && <DashboardCard title="Chấm công" desc="Lịch & Nghỉ" icon={<Calendar className="w-8 h-8 text-blue-500"/>} onClick={() => setActive('timekeeping')} />}
        {hasPermission('payroll') && <DashboardCard title="Bảng lương" desc="Tính lương" icon={<DollarSign className="w-8 h-8 text-green-600"/>} onClick={() => setActive('payroll')} />}
        {hasPermission('menu') && <DashboardCard title="Thực đơn" desc="Lên món" icon={<Utensils className="w-8 h-8 text-red-500"/>} onClick={() => setActive('menu')} />}
      </div>
    </div>
  );
}

const DashboardCard = ({ title, desc, icon, onClick }: any) => (
  <div onClick={onClick} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition cursor-pointer flex flex-col items-center text-center">
    <div className="mb-4 bg-gray-50 p-3 rounded-full">{icon}</div>
    <h3 className="text-lg font-bold text-gray-800">{title}</h3>
    <p className="text-sm text-gray-500">{desc}</p>
  </div>
);

export default App;