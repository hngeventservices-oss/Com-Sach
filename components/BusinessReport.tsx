import React, { useState, useEffect } from 'react';
import * as storage from '../services/storageService';
import { analyzeFinancialReport } from '../services/geminiService';
import { Expense, SalesRecord, PayrollRecord, FIXED_COST_CATEGORIES } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, AlertCircle, Lightbulb, Wallet, CreditCard, Sparkles, Printer, Loader2 } from 'lucide-react';

const BusinessReport: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  
  // Data State
  const [revenue, setRevenue] = useState(0);
  const [inputCost, setInputCost] = useState(0);
  const [fixedCost, setFixedCost] = useState(0);
  const [salaryCost, setSalaryCost] = useState(0);
  const [profit, setProfit] = useState(0);

  // Cash Flow State
  const [openingCash, setOpeningCash] = useState(0);
  const [openingBank, setOpeningBank] = useState(0);
  const [cashIn, setCashIn] = useState(0);
  const [transferIn, setTransferIn] = useState(0);
  const [cashOut, setCashOut] = useState(0);
  const [transferOut, setTransferOut] = useState(0);

  // AI State
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Breakdown Data for Charts
  const [costBreakdown, setCostBreakdown] = useState<any[]>([]);

  useEffect(() => {
    calculateReport();
    setAiAnalysis(null); // Reset AI on month change
  }, [selectedMonth]);

  const calculateReport = () => {
      // 1. Get Data
      const sales = storage.getSales();
      const expenses = storage.getExpenses();
      const payrolls = storage.getPayroll();
      const treasury = storage.getTreasuryByMonth(selectedMonth);

      // 2. Filter by Month
      const monthlySales = sales.filter(s => s.date.startsWith(selectedMonth));
      const monthlyExpenses = expenses.filter(e => e.date.startsWith(selectedMonth));
      const monthlyPayroll = payrolls.filter(p => p.month === selectedMonth && (p.status === 'paid' || p.status === 'confirmed' || p.status === 'payment_pending'));

      // 3. Revenue Calculations
      const totalRev = monthlySales.reduce((sum, s) => sum + s.totalRevenue, 0);
      const cIn = monthlySales.reduce((sum, s) => sum + s.cash, 0);
      const tIn = monthlySales.reduce((sum, s) => sum + s.transfer, 0);

      // 4. Cost Calculations
      const totalInput = monthlyExpenses
         .filter(e => !e.type || e.type === 'input')
         .reduce((sum, e) => sum + e.totalAmount, 0);

      const totalFixed = monthlyExpenses
         .filter(e => e.type === 'fixed')
         .reduce((sum, e) => sum + e.totalAmount, 0);

      const totalSalary = monthlyPayroll.reduce((sum, p) => sum + p.totalSalary, 0);

      const totalProfit = totalRev - (totalInput + totalFixed + totalSalary);

      // 5. Cash Flow Out Calculations
      const expCashOut = monthlyExpenses
          .filter(e => e.paymentMethod === 'cash')
          .reduce((sum, e) => sum + e.totalAmount, 0);

      const expTransferOut = monthlyExpenses
          .filter(e => e.paymentMethod === 'transfer')
          .reduce((sum, e) => sum + e.totalAmount, 0);

      const payrollTransferOut = totalSalary; 

      // 6. Update State
      setRevenue(totalRev);
      setInputCost(totalInput);
      setFixedCost(totalFixed);
      setSalaryCost(totalSalary);
      setProfit(totalProfit);

      setOpeningCash(treasury?.startCash || 0);
      setOpeningBank(treasury?.startBank || 0);

      setCashIn(cIn);
      setTransferIn(tIn);
      setCashOut(expCashOut);
      setTransferOut(expTransferOut + payrollTransferOut);

      // 7. Chart Data
      setCostBreakdown([
          { name: 'Mua sắm Nguyên liệu', value: totalInput, color: '#3b82f6' },
          { name: 'Chi phí Cố định', value: totalFixed, color: '#f97316' },
          { name: 'Lương Nhân viên', value: totalSalary, color: '#10b981' }
      ].filter(i => i.value > 0));
  };

  const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const totalCost = inputCost + fixedCost + salaryCost;

  // Closing Balances
  const closingCash = openingCash + cashIn - cashOut;
  const closingBank = openingBank + transferIn - transferOut;

  const handleRunAI = async () => {
      setIsAnalyzing(true);
      const data = {
          month: selectedMonth,
          revenue,
          totalCost,
          profit,
          profitMargin: profitMargin.toFixed(1),
          inputCost,
          fixedCost,
          salaryCost,
          openingCash, cashIn, cashOut, closingCash,
          openingBank, transferIn, transferOut, closingBank
      };
      
      const analysis = await analyzeFinancialReport(data);
      setAiAnalysis(analysis);
      setIsAnalyzing(false);
  };

  const handlePrint = () => {
      // Small timeout to ensure DOM is ready if needed, though usually direct call works
      setTimeout(() => {
          window.print();
      }, 100);
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm min-h-screen">
       {/* Header */}
       <div className="flex justify-between items-center mb-6 print:hidden">
           <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
               <TrendingUp className="w-6 h-6 text-indigo-600"/> Báo Cáo Kinh Doanh
           </h2>
           <div className="flex gap-3">
               <button 
                onClick={handlePrint} 
                className="bg-gray-800 text-white px-5 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-900 transition-colors shadow-sm"
               >
                   <Printer size={18}/> In Báo Cáo
               </button>
               <input 
                  type="month" 
                  className="p-2 border rounded-lg shadow-sm font-semibold text-gray-700 bg-gray-50 focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
               />
           </div>
       </div>

       {/* Print Header */}
       <div className="hidden print:block text-center mb-8 border-b-2 border-gray-800 pb-4">
           <h1 className="text-4xl font-bold uppercase text-gray-900 mb-2">Báo Cáo Tài Chính</h1>
           <div className="flex justify-between items-end mt-4">
               <div className="text-left">
                    <p className="text-lg text-gray-600 font-semibold">Tháng báo cáo: {selectedMonth}</p>
                    <p className="text-sm text-gray-500">Đơn vị: Cơm Sạch Manager Pro</p>
               </div>
               <div className="text-right">
                    <p className="text-sm text-gray-500 italic">Ngày lập: {new Date().toLocaleDateString('vi-VN')}</p>
               </div>
           </div>
       </div>

       {/* Overview Cards */}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 print:grid-cols-4">
           <div className="bg-gradient-to-br from-indigo-50 to-white p-6 rounded-xl border border-indigo-100 shadow-sm print:border-gray-300">
               <p className="text-indigo-600 font-bold text-sm uppercase tracking-wider mb-2">Tổng Doanh Thu</p>
               <p className="text-3xl font-extrabold text-gray-800">{revenue.toLocaleString()} đ</p>
           </div>
           <div className="bg-gradient-to-br from-red-50 to-white p-6 rounded-xl border border-red-100 shadow-sm print:border-gray-300">
               <p className="text-red-600 font-bold text-sm uppercase tracking-wider mb-2">Tổng Chi Phí</p>
               <p className="text-3xl font-extrabold text-gray-800">{totalCost.toLocaleString()} đ</p>
               <p className="text-[10px] text-gray-500 mt-2 font-medium bg-red-100 inline-block px-2 py-0.5 rounded">
                   Gồm: Nhập hàng + Cố định + Lương
               </p>
           </div>
           <div className={`p-6 rounded-xl border shadow-sm print:border-gray-300 ${profit >= 0 ? 'bg-gradient-to-br from-green-50 to-white border-green-100' : 'bg-gradient-to-br from-orange-50 to-white border-orange-100'}`}>
               <p className={`${profit >= 0 ? 'text-green-600' : 'text-orange-600'} font-bold text-sm uppercase tracking-wider mb-2`}>Lợi Nhuận Ròng</p>
               <p className="text-3xl font-extrabold text-gray-800">{profit.toLocaleString()} đ</p>
               <div className="flex items-center gap-1 text-sm mt-2 font-medium">
                   {profit >= 0 ? <TrendingUp size={16} className="text-green-500"/> : <TrendingDown size={16} className="text-orange-500"/>}
                   <span className={`${profit >= 0 ? 'text-green-700' : 'text-orange-700'}`}>{profitMargin.toFixed(1)}%</span> 
                   <span className="text-gray-400">biên lợi nhuận</span>
               </div>
           </div>
           <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 shadow-sm print:border-gray-300 flex flex-col justify-center">
               <p className="text-gray-600 font-bold text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
                   <Wallet size={16}/> Tồn quỹ Cuối kỳ
               </p>
               <div className="space-y-2">
                   <div className="flex justify-between text-sm items-center border-b border-gray-200 pb-1">
                       <span className="text-gray-500">Tiền mặt</span>
                       <span className={`font-bold font-mono ${closingCash >= 0 ? 'text-green-700' : 'text-red-600'}`}>{closingCash.toLocaleString()}</span>
                   </div>
                   <div className="flex justify-between text-sm items-center">
                       <span className="text-gray-500">Ngân hàng</span>
                       <span className={`font-bold font-mono ${closingBank >= 0 ? 'text-blue-700' : 'text-red-600'}`}>{closingBank.toLocaleString()}</span>
                   </div>
               </div>
           </div>
       </div>

       {/* Detailed Cash Flow Section */}
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 print:gap-6">
           <div className="bg-white border border-green-100 rounded-xl overflow-hidden shadow-sm print:border-gray-300">
                <div className="bg-green-50 px-5 py-3 border-b border-green-100 flex items-center gap-2">
                    <div className="p-1.5 bg-green-200 rounded text-green-700"><DollarSign size={16}/></div>
                    <h3 className="font-bold text-green-900">Dòng tiền mặt (Cash)</h3>
                </div>
                <div className="p-5 space-y-3">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 font-medium">Tồn đầu kỳ</span>
                        <span className="font-mono text-gray-700">{openingCash.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                         <span className="text-gray-500">Thu bán hàng</span>
                         <span className="font-mono font-bold text-green-600">+{cashIn.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-dashed border-gray-200 pb-3">
                         <span className="text-gray-500">Chi hoạt động</span>
                         <span className="font-mono font-bold text-red-500">-{cashOut.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 text-base">
                        <span className="font-bold text-gray-800">Tồn cuối kỳ</span>
                        <span className="font-mono font-bold text-green-800 bg-green-50 px-2 py-1 rounded">{closingCash.toLocaleString()} đ</span>
                    </div>
                </div>
           </div>

           <div className="bg-white border border-blue-100 rounded-xl overflow-hidden shadow-sm print:border-gray-300">
                <div className="bg-blue-50 px-5 py-3 border-b border-blue-100 flex items-center gap-2">
                    <div className="p-1.5 bg-blue-200 rounded text-blue-700"><CreditCard size={16}/></div>
                    <h3 className="font-bold text-blue-900">Dòng tiền Ngân hàng (Bank)</h3>
                </div>
                <div className="p-5 space-y-3">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 font-medium">Tồn đầu kỳ</span>
                        <span className="font-mono text-gray-700">{openingBank.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                         <span className="text-gray-500">Thu chuyển khoản</span>
                         <span className="font-mono font-bold text-blue-600">+{transferIn.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-dashed border-gray-200 pb-3">
                         <span className="text-gray-500">Chi phí & Lương</span>
                         <span className="font-mono font-bold text-red-500">-{transferOut.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 text-base">
                        <span className="font-bold text-gray-800">Tồn cuối kỳ</span>
                        <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-1 rounded">{closingBank.toLocaleString()} đ</span>
                    </div>
                </div>
           </div>
       </div>

       {/* CHARTS SECTION */}
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 print:break-inside-avoid">
           {/* Financial Bar Chart */}
           <div className="bg-white border rounded-xl p-6 shadow-sm print:border-gray-300">
               <div className="flex items-center justify-between mb-6">
                   <h3 className="font-bold text-gray-800">Biểu đồ Tài chính</h3>
                   <span className="text-xs font-medium bg-gray-100 text-gray-500 px-2 py-1 rounded">{selectedMonth}</span>
               </div>
               <div className="h-72">
                   <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={[
                                { name: 'Doanh thu', amount: revenue, fill: '#6366f1' },
                                { name: 'Chi phí', amount: totalCost, fill: '#ef4444' },
                                { name: 'Lợi nhuận', amount: profit, fill: profit >= 0 ? '#22c55e' : '#f97316' },
                            ]}
                            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `${val/1000000}M`} tick={{fill: '#6b7280', fontSize: 12}} />
                            <Tooltip 
                                formatter={(val: number) => val.toLocaleString() + ' đ'} 
                                cursor={{fill: '#f3f4f6'}}
                                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                            />
                            <Bar dataKey="amount" radius={[6, 6, 0, 0]} barSize={50} />
                        </BarChart>
                   </ResponsiveContainer>
               </div>
           </div>

           {/* Cost Structure Pie Chart */}
           <div className="bg-white border rounded-xl p-6 shadow-sm print:border-gray-300">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-gray-800">Cơ cấu Chi phí</h3>
                    <div className="text-xs text-gray-500">Phân bổ chi tiêu</div>
                </div>
                {totalCost > 0 ? (
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={costBreakdown}
                                    innerRadius={70} 
                                    outerRadius={100}
                                    paddingAngle={3}
                                    dataKey="value"
                                    // LABEL REMOVED HERE AS REQUESTED
                                >
                                    {costBreakdown.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    formatter={(val:number) => [val.toLocaleString() + ' đ', 'Số tiền']}
                                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                />
                                <Legend 
                                    verticalAlign="bottom" 
                                    height={36} 
                                    iconType="circle"
                                    formatter={(value, entry: any) => (
                                        <span className="text-sm text-gray-600 font-medium ml-1">{value}</span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="h-72 flex flex-col items-center justify-center text-gray-400">
                        <PieChart size={48} className="mb-2 opacity-20"/>
                        <p>Chưa có dữ liệu chi phí</p>
                    </div>
                )}
           </div>
       </div>

       {/* AI Analysis Section */}
       <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-6 shadow-sm print:break-inside-avoid print:border-gray-300 print:bg-white">
            <h3 className="font-bold text-yellow-900 flex items-center gap-2 mb-4 text-lg">
                <Sparkles className="w-6 h-6 text-yellow-600"/> Phân tích từ Chuyên gia AI
            </h3>
            
            {!aiAnalysis ? (
                <div className="text-center py-8">
                    <button 
                        onClick={handleRunAI}
                        disabled={isAnalyzing}
                        className="bg-yellow-600 text-white px-8 py-3 rounded-full font-bold hover:bg-yellow-700 hover:shadow-lg flex items-center gap-2 mx-auto disabled:opacity-50 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                        {isAnalyzing ? <Loader2 className="animate-spin"/> : <Lightbulb size={20}/>}
                        {isAnalyzing ? 'Đang phân tích dữ liệu...' : 'Yêu cầu Phân tích ngay'}
                    </button>
                    <p className="text-sm text-gray-600 mt-4 max-w-lg mx-auto leading-relaxed">
                        Hệ thống sẽ sử dụng AI để đọc toàn bộ dữ liệu tài chính tháng {selectedMonth}, đưa ra nhận xét về biên lợi nhuận, và cảnh báo các rủi ro dòng tiền tiềm ẩn.
                    </p>
                </div>
            ) : (
                <div className="prose prose-sm text-gray-800 max-w-none bg-white/50 p-6 rounded-lg border border-yellow-100">
                        <div className="whitespace-pre-wrap leading-relaxed font-medium">{aiAnalysis}</div>
                        <div className="mt-6 pt-4 border-t border-yellow-200/50 flex justify-end">
                            <button onClick={() => setAiAnalysis(null)} className="text-sm text-indigo-600 hover:text-indigo-800 font-bold underline">Phân tích lại</button>
                        </div>
                </div>
            )}
       </div>
    </div>
  );
};

export default BusinessReport;