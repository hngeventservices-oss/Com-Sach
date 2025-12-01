import React, { useState, useEffect } from 'react';
import * as storage from '../services/storageService';
import { TreasuryRecord } from '../types';
import { Save, Wallet, CreditCard, TrendingUp, Calendar, ArrowRight } from 'lucide-react';

const TreasuryManager: React.FC = () => {
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
    const [startCash, setStartCash] = useState(0);
    const [startBank, setStartBank] = useState(0);
    const [loading, setLoading] = useState(false);

    // Live calculations
    const [currentCash, setCurrentCash] = useState(0);
    const [currentBank, setCurrentBank] = useState(0);

    useEffect(() => {
        loadData();
    }, [selectedMonth]);

    const loadData = () => {
        // Load Treasury Config
        const treasury = storage.getTreasuryByMonth(selectedMonth);
        if (treasury) {
            setStartCash(treasury.startCash);
            setStartBank(treasury.startBank);
        } else {
            setStartCash(0);
            setStartBank(0);
        }

        // Calculate Real-time Balance
        const sales = storage.getSales().filter(s => s.date.startsWith(selectedMonth));
        const expenses = storage.getExpenses().filter(e => e.date.startsWith(selectedMonth));
        const payrolls = storage.getPayroll().filter(p => p.month === selectedMonth && p.status === 'paid'); // Assuming payroll is paid via bank mostly

        const cashIn = sales.reduce((sum, s) => sum + s.cash, 0);
        const transferIn = sales.reduce((sum, s) => sum + s.transfer, 0);

        const cashOut = expenses.filter(e => e.paymentMethod === 'cash').reduce((sum, e) => sum + e.totalAmount, 0);
        const transferOut = expenses.filter(e => e.paymentMethod === 'transfer').reduce((sum, e) => sum + e.totalAmount, 0);
        
        // Assume Payroll is Transfer (standard practice) or check later if needed
        const payrollOut = payrolls.reduce((sum, p) => sum + p.totalSalary, 0);

        setCurrentCash((treasury?.startCash || 0) + cashIn - cashOut);
        setCurrentBank((treasury?.startBank || 0) + transferIn - transferOut - payrollOut);
    };

    const handleSave = () => {
        setLoading(true);
        const record: TreasuryRecord = {
            month: selectedMonth,
            startCash,
            startBank
        };
        storage.saveTreasury(record);
        
        // Fake delay for UX
        setTimeout(() => {
            setLoading(false);
            loadData(); // Refresh calculations
            alert(`Đã lưu ngân sách đầu tháng ${selectedMonth}`);
        }, 500);
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow-sm min-h-[80vh]">
            <div className="flex items-center justify-between mb-8 border-b pb-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Wallet className="w-8 h-8 text-emerald-600" /> Quản lý Ngân Quỹ
                </h2>
                <div className="flex items-center gap-3">
                    <Calendar className="text-gray-500" />
                    <input 
                        type="month" 
                        value={selectedMonth} 
                        onChange={e => setSelectedMonth(e.target.value)}
                        className="p-2 border rounded font-bold text-gray-700"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Configuration Section */}
                <div className="space-y-6">
                    <h3 className="text-lg font-bold text-gray-700 uppercase tracking-wide">1. Thiết lập Số dư Đầu kỳ</h3>
                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                        <div className="mb-6">
                            <label className="block text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                <Wallet className="w-4 h-4"/> Ví Tiền Mặt (Đầu tháng)
                            </label>
                            <div className="relative">
                                <input 
                                    type="number" 
                                    className="w-full p-3 pl-4 pr-12 text-lg font-bold border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={startCash}
                                    onChange={e => setStartCash(Number(e.target.value))}
                                />
                                <span className="absolute right-4 top-3.5 text-gray-400 font-medium">VNĐ</span>
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-bold text-gray-600 mb-2 flex items-center gap-2">
                                <CreditCard className="w-4 h-4"/> Ví Ngân Hàng (Đầu tháng)
                            </label>
                            <div className="relative">
                                <input 
                                    type="number" 
                                    className="w-full p-3 pl-4 pr-12 text-lg font-bold border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={startBank}
                                    onChange={e => setStartBank(Number(e.target.value))}
                                />
                                <span className="absolute right-4 top-3.5 text-gray-400 font-medium">VNĐ</span>
                            </div>
                        </div>

                        <button 
                            onClick={handleSave}
                            disabled={loading}
                            className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700 shadow-lg flex justify-center items-center gap-2 transition-all"
                        >
                            <Save size={20} /> {loading ? 'Đang lưu...' : 'Lưu Ngân Sách'}
                        </button>
                    </div>
                </div>

                {/* Status Section */}
                <div className="space-y-6">
                    <h3 className="text-lg font-bold text-gray-700 uppercase tracking-wide">2. Tình hình Tài chính Hiện tại</h3>
                    
                    <div className="grid grid-cols-1 gap-4">
                        {/* Cash Card */}
                        <div className="bg-gradient-to-br from-green-50 to-emerald-100 p-6 rounded-xl border border-emerald-200 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <p className="text-emerald-800 font-semibold flex items-center gap-2"><Wallet size={18}/> Tiền mặt thực tế</p>
                                    <p className="text-xs text-emerald-600 mt-1">Đầu kỳ + Thu - Chi</p>
                                </div>
                                <div className="bg-white p-2 rounded-full text-emerald-600 shadow-sm"><TrendingUp size={20}/></div>
                            </div>
                            <p className="text-3xl font-bold text-emerald-900 mt-2">{currentCash.toLocaleString()} đ</p>
                        </div>

                        {/* Bank Card */}
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-6 rounded-xl border border-blue-200 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <p className="text-blue-800 font-semibold flex items-center gap-2"><CreditCard size={18}/> Tài khoản Ngân hàng</p>
                                    <p className="text-xs text-blue-600 mt-1">Đầu kỳ + Thu CK - Chi CK/Lương</p>
                                </div>
                                <div className="bg-white p-2 rounded-full text-blue-600 shadow-sm"><TrendingUp size={20}/></div>
                            </div>
                            <p className="text-3xl font-bold text-blue-900 mt-2">{currentBank.toLocaleString()} đ</p>
                        </div>
                    </div>
                    
                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 text-sm text-yellow-800">
                        <p className="font-bold flex items-center gap-2 mb-1">Lưu ý:</p>
                        <p>Số liệu "Thực tế" được tính toán dựa trên dữ liệu nhập từ module Doanh Thu và Chi Phí kết hợp với số dư đầu kỳ bạn nhập ở bên trái. Hãy đảm bảo nhập đầy đủ các khoản thu chi để số liệu chính xác.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TreasuryManager;