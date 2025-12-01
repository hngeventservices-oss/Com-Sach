import React, { useState, useEffect } from 'react';
import { Employee, PayrollRecord, Attendance } from '../types';
import * as storage from '../services/storageService';
import { DollarSign, Send, CheckCircle, AlertCircle, Settings, QrCode, X, CreditCard, Save, Edit, RefreshCw, ArrowRight, Upload, Eye, Image as ImageIcon, Calendar } from 'lucide-react';

interface Props {
  currentUser: Employee;
  onNavigate?: (module: string, params?: any) => void;
}

const BANKS = [
    { bin: '970422', name: 'MB Bank' },
    { bin: '970436', name: 'Vietcombank' },
    { bin: '970415', name: 'VietinBank' },
    { bin: '970418', name: 'BIDV' },
    { bin: '970405', name: 'Agribank' },
    { bin: '970407', name: 'Techcombank' },
    { bin: '970423', name: 'TPBank' },
    { bin: '970432', name: 'VPBank' },
];

const PayrollManager: React.FC<Props> = ({ currentUser, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'config'>('overview');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  
  // UI States
  const [disputeId, setDisputeId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  
  // Payment Modal State
  const [showQR, setShowQR] = useState<{ url: string, amount: number, empName: string, recordId: string } | null>(null);
  const [paymentProofImg, setPaymentProofImg] = useState<string | null>(null);

  // View Proof Modal
  const [viewProof, setViewProof] = useState<{ img: string, date: string, name: string } | null>(null);

  // Edit Detail Modal State
  const [editingRecord, setEditingRecord] = useState<Partial<PayrollRecord> & { employeeName?: string } | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setEmployees(storage.getEmployees());
    setAttendance(storage.getAttendance());
    setPayrolls(storage.getPayroll());
  };

  // --- LOGIC ---

  const getOrInitRecord = (emp: Employee) => {
    const existing = payrolls.find(p => p.employeeId === emp.id && p.month === selectedMonth);
    if (existing) return existing;

    // Default Calculation for new draft
    const workedDays = attendance.filter(a => 
       a.employeeId === emp.id && 
       a.date.startsWith(selectedMonth) && 
       a.status === 'present'
    ).length;

    // Daily Rate
    const dailyRate = emp.baseSalary / 28;
    const baseTotal = Math.round(dailyRate * workedDays);

    return {
        id: '', // New
        employeeId: emp.id,
        month: selectedMonth,
        workedDays,
        baseSalarySnapshot: emp.baseSalary,
        bonus: 0,
        bonusReason: '',
        penalty: 0,
        penaltyReason: '',
        totalSalary: baseTotal,
        status: 'draft' as const
    };
  };

  const openEditModal = (emp: Employee) => {
      const record = getOrInitRecord(emp);
      setEditingRecord({ 
          ...record, 
          employeeName: emp.name 
      });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingRecord) return;

      const dailyRate = editingRecord.baseSalarySnapshot! / 28;
      const salaryFromWork = Math.round(dailyRate * (editingRecord.workedDays || 0));
      const total = salaryFromWork + (editingRecord.bonus || 0) - (editingRecord.penalty || 0);

      const newRecord: PayrollRecord = {
          id: editingRecord.id || Date.now().toString(),
          employeeId: editingRecord.employeeId!,
          month: selectedMonth,
          workedDays: editingRecord.workedDays!,
          baseSalarySnapshot: editingRecord.baseSalarySnapshot!,
          bonus: editingRecord.bonus || 0,
          bonusReason: editingRecord.bonusReason || '',
          penalty: editingRecord.penalty || 0,
          penaltyReason: editingRecord.penaltyReason || '',
          totalSalary: total > 0 ? total : 0,
          status: (editingRecord.status === 'draft' || !editingRecord.status) ? 'draft' : editingRecord.status as any,
          disputeReason: editingRecord.disputeReason // Preserve if any
      };

      storage.savePayroll(newRecord);
      setEditingRecord(null);
      refreshData();
  };

  const handleAdminPublish = (record: PayrollRecord) => {
      storage.savePayroll({ ...record, status: 'published' });
      refreshData();
  };

  // Logic: Go to Timekeeping to fix
  const handleFixTimekeeping = (record: PayrollRecord) => {
      if (onNavigate) {
          onNavigate('timekeeping', { employeeId: record.employeeId, month: record.month });
      } else {
          alert("Vui lòng truy cập Module Chấm công để sửa thủ công.");
      }
  };

  // Logic: Recalculate attendance from DB, update record, set status to Published, clear dispute
  const handleRecalculateAndSend = (record: PayrollRecord) => {
      // 1. Get fresh attendance count
      const freshWorkedDays = attendance.filter(a => 
          a.employeeId === record.employeeId && 
          a.date.startsWith(selectedMonth) && 
          a.status === 'present'
      ).length;

      // 2. Recalculate Total
      const dailyRate = record.baseSalarySnapshot / 28;
      const newTotal = Math.round((dailyRate * freshWorkedDays) + record.bonus - record.penalty);

      // 3. Update Record
      const updated: PayrollRecord = {
          ...record,
          workedDays: freshWorkedDays,
          totalSalary: newTotal > 0 ? newTotal : 0,
          status: 'published', // Send back to staff immediately
          disputeReason: undefined // Clear dispute flag
      };

      storage.savePayroll(updated);
      refreshData();
      alert(`Đã cập nhật lại: ${freshWorkedDays} công. Đã gửi lại cho nhân viên.`);
  };

  const handleStaffConfirm = (record: PayrollRecord) => {
      storage.savePayroll({ ...record, status: 'payment_pending' });
      refreshData();
  };

  const handleStaffDispute = () => {
      if (!disputeId) return;
      const record = payrolls.find(p => p.id === disputeId);
      if (record) {
          storage.savePayroll({ ...record, status: 'disputed', disputeReason });
      }
      setDisputeId(null);
      setDisputeReason('');
      refreshData();
  };

  const handleGenerateQR = (record: PayrollRecord) => {
      const emp = employees.find(e => e.id === record.employeeId);
      if (!emp || !emp.bankBin || !emp.bankNumber) {
          alert(`Chưa cấu hình thông tin ngân hàng cho nhân viên ${emp?.name}`);
          return;
      }
      const desc = encodeURIComponent(`Lương T${selectedMonth.split('-')[1]} ${emp.name}`);
      const qrUrl = `https://img.vietqr.io/image/${emp.bankBin}-${emp.bankNumber}-compact2.png?amount=${record.totalSalary}&addInfo=${desc}&accountName=${encodeURIComponent(emp.bankOwner || '')}`;

      setPaymentProofImg(null); // Reset proof
      setShowQR({
          url: qrUrl,
          amount: record.totalSalary,
          empName: emp.name,
          recordId: record.id
      });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = () => {
          setPaymentProofImg(reader.result as string);
      };
      reader.readAsDataURL(file);
  };

  const handleConfirmPayment = () => {
      if (showQR && paymentProofImg) {
          const record = payrolls.find(p => p.id === showQR.recordId);
          if (record) {
              storage.savePayroll({ 
                  ...record, 
                  status: 'paid',
                  proofImage: paymentProofImg,
                  paymentDate: new Date().toISOString()
              });
          }
          setShowQR(null);
          setPaymentProofImg(null);
          refreshData();
      }
  };

  const handleViewProof = (record: PayrollRecord, empName: string) => {
      if (record.proofImage && record.paymentDate) {
          setViewProof({
              img: record.proofImage,
              date: record.paymentDate,
              name: empName
          });
      }
  };

  // --- CONFIG COMPONENT ---
  const ConfigView = () => {
      const [localEmps, setLocalEmps] = useState(employees);

      const handleChange = (id: string, field: keyof Employee, value: any) => {
          setLocalEmps(prev => prev.map(e => e.id === id ? { ...e, [field]: value } : e));
      };

      const saveConfig = (emp: Employee) => {
          storage.updateEmployee(emp);
          refreshData();
          alert(`Đã lưu cấu hình cho ${emp.name}`);
      };

      return (
          <div className="bg-white rounded-lg border">
              <div className="p-4 border-b bg-gray-50 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-gray-600" />
                  <h3 className="font-bold text-gray-700">Cấu hình Lương & Tài khoản nhận tiền</h3>
              </div>
              <div className="overflow-x-auto p-4">
                  <table className="w-full text-left text-sm">
                      <thead className="bg-gray-100">
                          <tr>
                              <th className="p-3">Nhân viên</th>
                              <th className="p-3">Lương Tháng (VNĐ)</th>
                              <th className="p-3">Lương Ngày (chia 28)</th>
                              <th className="p-3">Ngân hàng (VietQR)</th>
                              <th className="p-3">Số tài khoản</th>
                              <th className="p-3">Tên chủ TK</th>
                              <th className="p-3"></th>
                          </tr>
                      </thead>
                      <tbody>
                          {localEmps.map(emp => (
                              <tr key={emp.id} className="border-b">
                                  <td className="p-3 font-medium">{emp.name}</td>
                                  <td className="p-3">
                                      <input 
                                        type="number" 
                                        className="border p-1 rounded w-32"
                                        value={emp.baseSalary}
                                        onChange={e => handleChange(emp.id, 'baseSalary', Number(e.target.value))}
                                      />
                                  </td>
                                  <td className="p-3 text-gray-500 font-semibold">
                                      {(Math.round(emp.baseSalary / 28)).toLocaleString()} đ
                                  </td>
                                  <td className="p-3">
                                      <select 
                                        className="border p-1 rounded w-32"
                                        value={emp.bankBin || ''}
                                        onChange={e => handleChange(emp.id, 'bankBin', e.target.value)}
                                      >
                                          <option value="">-- Bank --</option>
                                          {BANKS.map(b => <option key={b.bin} value={b.bin}>{b.name}</option>)}
                                      </select>
                                  </td>
                                  <td className="p-3">
                                      <input 
                                        type="text" 
                                        className="border p-1 rounded w-32"
                                        value={emp.bankNumber || ''}
                                        placeholder="STK"
                                        onChange={e => handleChange(emp.id, 'bankNumber', e.target.value)}
                                      />
                                  </td>
                                  <td className="p-3">
                                      <input 
                                        type="text" 
                                        className="border p-1 rounded w-32 uppercase"
                                        value={emp.bankOwner || ''}
                                        placeholder="Tên in hoa"
                                        onChange={e => handleChange(emp.id, 'bankOwner', e.target.value.toUpperCase())}
                                      />
                                  </td>
                                  <td className="p-3">
                                      <button onClick={() => saveConfig(emp)} className="text-blue-600 hover:bg-blue-50 p-2 rounded">
                                          <Save size={18} />
                                      </button>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
                  <p className="text-xs text-gray-500 mt-2">* Lương ngày được tính tự động bằng Lương tháng chia cho 28.</p>
              </div>
          </div>
      );
  };

  // --- PAYROLL TABLE (ADMIN) ---
  const AdminPayrollView = () => (
      <div className="overflow-x-auto bg-white border rounded-lg">
          <table className="w-full text-left text-sm">
              <thead className="bg-gray-100">
                  <tr>
                      <th className="p-3">Nhân viên</th>
                      <th className="p-3">Số công</th>
                      <th className="p-3">Lương CB (Tháng)</th>
                      <th className="p-3">Thưởng</th>
                      <th className="p-3">Phạt</th>
                      <th className="p-3">Tổng Lương</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Hành động</th>
                  </tr>
              </thead>
              <tbody>
                  {employees.map(emp => {
                      const existing = payrolls.find(p => p.employeeId === emp.id && p.month === selectedMonth);
                      // Calculate temp draft view if not exists
                      const record = existing || getOrInitRecord(emp);
                      const isDraft = !existing || existing.status === 'draft';
                      const isDisputed = existing?.status === 'disputed';
                      const canEdit = isDraft || isDisputed;

                      return (
                          <tr key={emp.id} className="border-t hover:bg-gray-50">
                              <td className="p-3 font-medium">
                                  {emp.name}
                                  {isDisputed && <div className="text-red-500 text-xs mt-1 font-bold animate-pulse">⚠️ {existing?.disputeReason}</div>}
                              </td>
                              <td className="p-3">{record.workedDays} / 28</td>
                              <td className="p-3 text-gray-500">{(record.baseSalarySnapshot).toLocaleString()}</td>
                              <td className="p-3 text-green-600">
                                  <div>+{record.bonus.toLocaleString()}</div>
                                  {record.bonusReason && <div className="text-[10px] text-gray-500 italic max-w-[100px] truncate">{record.bonusReason}</div>}
                              </td>
                              <td className="p-3 text-red-600">
                                  <div>-{record.penalty.toLocaleString()}</div>
                                  {record.penaltyReason && <div className="text-[10px] text-gray-500 italic max-w-[100px] truncate">{record.penaltyReason}</div>}
                              </td>
                              <td className="p-3 font-bold text-blue-700 text-base">
                                  {record.totalSalary.toLocaleString()} đ
                              </td>
                              <td className="p-3">
                                  {!existing && <span className="bg-gray-100 px-2 py-1 rounded text-xs">Chưa tạo</span>}
                                  {existing?.status === 'draft' && <span className="bg-gray-200 px-2 py-1 rounded text-xs">Bản nháp</span>}
                                  {existing?.status === 'published' && <span className="bg-blue-100 text-blue-600 px-2 py-1 rounded text-xs">Chờ xác nhận</span>}
                                  {existing?.status === 'confirmed' && <span className="bg-green-100 text-green-600 px-2 py-1 rounded text-xs">Đã xác nhận</span>}
                                  {existing?.status === 'payment_pending' && <span className="bg-purple-100 text-purple-600 px-2 py-1 rounded text-xs font-bold animate-pulse">Chờ thanh toán</span>}
                                  {existing?.status === 'paid' && <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded text-xs font-bold">Đã thanh toán</span>}
                                  {isDisputed && <span className="bg-red-100 text-red-600 px-2 py-1 rounded text-xs font-bold">Khiếu nại</span>}
                              </td>
                              <td className="p-3">
                                  {canEdit && (
                                      <button onClick={() => openEditModal(emp)} className="text-blue-600 hover:bg-blue-50 p-2 rounded mr-2" title="Chỉnh sửa thưởng/phạt">
                                          <Edit size={16} />
                                      </button>
                                  )}
                                  
                                  {/* Dispute Actions */}
                                  {isDisputed && (
                                      <div className="flex flex-col gap-1">
                                          <button onClick={() => handleFixTimekeeping(existing!)} className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs hover:bg-orange-200 flex items-center gap-1">
                                              <Calendar size={12} /> Sửa chấm công
                                          </button>
                                          <button onClick={() => handleRecalculateAndSend(existing!)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700 flex items-center gap-1">
                                              <RefreshCw size={12} /> Tính & Gửi lại
                                          </button>
                                      </div>
                                  )}

                                  {/* Standard Publish Button (Only for drafts) */}
                                  {(existing?.status === 'draft') && (
                                      <button onClick={() => handleAdminPublish(existing!)} className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700">
                                          Gửi NV
                                      </button>
                                  )}

                                  {existing?.status === 'payment_pending' && (
                                      <button onClick={() => handleGenerateQR(existing)} className="bg-purple-600 text-white px-3 py-1 rounded text-xs hover:bg-purple-700 flex items-center gap-1">
                                          <QrCode size={12} /> Duyệt Chi
                                      </button>
                                  )}

                                  {existing?.status === 'paid' && existing.proofImage && (
                                       <button onClick={() => handleViewProof(existing, emp.name)} className="text-teal-600 bg-teal-50 hover:bg-teal-100 px-2 py-1 rounded text-xs flex items-center gap-1">
                                           <Eye size={14}/> Xem Bill
                                       </button>
                                  )}
                              </td>
                          </tr>
                      );
                  })}
              </tbody>
          </table>
      </div>
  );

  // --- STAFF VIEW ---
  const StaffPayrollView = () => {
    // 1. Check for Pending Actions across ALL months
    const allPendingConfirmations = payrolls.filter(
        p => p.employeeId === currentUser.id && p.status === 'published'
    );

    const myRecord = payrolls.find(p => p.employeeId === currentUser.id && p.month === selectedMonth);
    
    return (
        <div className="max-w-2xl mx-auto space-y-6">
            
            {/* ALERT BOX for Pending Confirmations (if any exist, regardless of selected month) */}
            {allPendingConfirmations.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 shadow-sm animate-pulse">
                    <h3 className="font-bold text-yellow-800 flex items-center gap-2 mb-2">
                        <AlertCircle className="w-5 h-5"/> Cần xác nhận bảng lương cũ
                    </h3>
                    <p className="text-sm text-yellow-700 mb-3">
                        Bạn có {allPendingConfirmations.length} bảng lương chưa xác nhận. Vui lòng kiểm tra ngay.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {allPendingConfirmations.map(p => (
                            <button 
                                key={p.id}
                                onClick={() => setSelectedMonth(p.month)}
                                className="bg-white border border-yellow-300 text-yellow-800 px-3 py-1 rounded text-xs font-semibold hover:bg-yellow-100 flex items-center gap-1"
                            >
                                Tháng {p.month} <ArrowRight size={10}/>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Current Selected Month View */}
            {!myRecord ? (
                <div className="p-8 text-center text-gray-500 bg-gray-50 rounded border border-dashed">
                    Chưa có dữ liệu bảng lương cho tháng {selectedMonth}.
                </div>
            ) : (
                <div className="bg-white border rounded-xl p-6 shadow-sm relative">
                    {myRecord.status === 'paid' && (
                        <div className="absolute top-4 right-4 transform rotate-12 border-2 border-teal-500 text-teal-500 font-bold px-4 py-1 rounded text-xl opacity-50">
                            ĐÃ THANH TOÁN
                        </div>
                    )}
                    <div className="flex justify-between items-center border-b pb-4 mb-4">
                        <h3 className="text-xl font-bold text-gray-800">Phiếu lương tháng {selectedMonth}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold bg-gray-100`}>
                            {myRecord.status === 'confirmed' || myRecord.status === 'payment_pending' ? 'Đã xác nhận' : 
                            myRecord.status === 'disputed' ? 'Đang khiếu nại' : 
                            myRecord.status === 'paid' ? 'Hoàn tất' : 'Chờ xác nhận'}
                        </span>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Lương cơ bản (Tháng):</span>
                            <span className="font-medium">{myRecord.baseSalarySnapshot.toLocaleString()} đ</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Số công ghi nhận:</span>
                            <span className="font-medium">{myRecord.workedDays} / 28</span>
                        </div>
                        
                        {/* Bonus Section */}
                        <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                        <div className="flex justify-between items-center">
                            <span className="text-green-800 font-semibold">Thưởng</span>
                            <span className="font-bold text-green-700">+{myRecord.bonus.toLocaleString()} đ</span>
                        </div>
                        {myRecord.bonusReason && (
                            <p className="text-xs text-green-600 mt-1 italic">Lý do: {myRecord.bonusReason}</p>
                        )}
                        </div>

                        {/* Penalty Section */}
                        <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                        <div className="flex justify-between items-center">
                            <span className="text-red-800 font-semibold">Phạt / Khấu trừ</span>
                            <span className="font-bold text-red-700">-{myRecord.penalty.toLocaleString()} đ</span>
                        </div>
                        {myRecord.penaltyReason && (
                            <p className="text-xs text-red-600 mt-1 italic">Lý do: {myRecord.penaltyReason}</p>
                        )}
                        </div>

                        <div className="flex justify-between text-lg pt-4 border-t mt-2">
                            <span className="font-bold text-gray-800">Thực lĩnh:</span>
                            <span className="font-bold text-blue-700">{myRecord.totalSalary.toLocaleString()} đ</span>
                        </div>
                    </div>

                    {myRecord.status === 'published' && (
                        <div className="flex gap-4 mt-8">
                            <button onClick={() => handleStaffConfirm(myRecord)} className="flex-1 bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 flex justify-center items-center gap-2">
                                <CheckCircle size={18} /> Xác nhận Đúng
                            </button>
                            <button onClick={() => setDisputeId(myRecord.id)} className="flex-1 bg-red-100 text-red-600 py-2 rounded-lg font-semibold hover:bg-red-200 flex justify-center items-center gap-2">
                                <AlertCircle size={18} /> Khiếu nại
                            </button>
                        </div>
                    )}
                    
                    {myRecord.status === 'paid' && myRecord.proofImage && (
                        <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-100">
                             <h4 className="font-bold text-teal-800 mb-2 flex items-center gap-2"><CheckCircle size={16}/> Chứng từ thanh toán</h4>
                             <p className="text-xs text-teal-600 mb-2">Thanh toán ngày: {new Date(myRecord.paymentDate!).toLocaleString('vi-VN')}</p>
                             <button onClick={() => handleViewProof(myRecord, currentUser.name)} className="text-sm bg-white border border-teal-200 px-3 py-1 rounded text-teal-700 hover:bg-teal-50 flex items-center gap-2">
                                 <ImageIcon size={14}/> Xem ảnh hóa đơn
                             </button>
                        </div>
                    )}

                    {myRecord.status === 'disputed' && (
                        <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded">
                            Khiếu nại: "{myRecord.disputeReason}".
                        </div>
                    )}
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm min-h-[80vh]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <DollarSign className="w-6 h-6 text-green-600" /> Bảng lương & Đối soát
                </h2>
                <input 
                    type="month" 
                    value={selectedMonth} 
                    onChange={e => setSelectedMonth(e.target.value)}
                    className="p-2 border rounded shadow-sm"
                />
            </div>
            {currentUser.role === 'admin' && (
                <div className="flex bg-gray-100 p-1 rounded-lg">
                    <button 
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 rounded text-sm font-medium ${activeTab === 'overview' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}
                    >
                        Bảng lương
                    </button>
                    <button 
                         onClick={() => setActiveTab('config')}
                        className={`px-4 py-2 rounded text-sm font-medium ${activeTab === 'config' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}
                    >
                        Cấu hình Lương
                    </button>
                </div>
            )}
        </div>

        {currentUser.role === 'admin' ? (
            activeTab === 'config' ? <ConfigView /> : <AdminPayrollView />
        ) : (
            <StaffPayrollView />
        )}

        {/* Dispute Modal */}
        {disputeId && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg w-96 shadow-xl">
                    <h3 className="text-lg font-bold mb-4 text-red-600">Khiếu nại bảng lương</h3>
                    <textarea 
                        className="w-full p-2 border rounded mb-4 h-32"
                        placeholder="Nhập lý do sai sót..."
                        value={disputeReason}
                        onChange={e => setDisputeReason(e.target.value)}
                    ></textarea>
                     <div className="flex justify-end gap-2">
                          <button onClick={() => setDisputeId(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Hủy</button>
                          <button onClick={handleStaffDispute} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">Gửi khiếu nại</button>
                      </div>
                </div>
            </div>
        )}

        {/* QR Payment Modal */}
        {showQR && (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
                <div className="bg-white p-6 rounded-2xl w-[400px] shadow-2xl flex flex-col items-center max-h-[90vh] overflow-y-auto">
                     <div className="w-full flex justify-between items-center mb-4">
                         <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                             <CreditCard className="w-5 h-5 text-purple-600"/> Thanh toán Lương
                         </h3>
                         <button onClick={() => setShowQR(null)} className="text-gray-400 hover:text-gray-600"><X/></button>
                     </div>
                     
                     <div className="bg-purple-50 p-4 rounded-xl w-full flex flex-col items-center mb-4">
                         <p className="text-sm text-gray-500 mb-2">Quét mã bằng App Ngân hàng</p>
                         <img src={showQR.url} alt="VietQR" className="w-56 h-56 object-contain mix-blend-multiply" />
                         <p className="font-bold text-xl mt-4 text-gray-800">{showQR.amount.toLocaleString()} VND</p>
                         <p className="text-sm text-purple-700 font-medium">{showQR.empName}</p>
                     </div>

                     <div className="w-full mb-4">
                         <label className="block text-sm font-bold text-gray-700 mb-2">Tải lên ảnh Ủy nhiệm chi / Bill *</label>
                         <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                             {paymentProofImg ? (
                                 <img src={paymentProofImg} className="h-full object-contain" alt="Proof" />
                             ) : (
                                 <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                     <Upload className="w-8 h-8 mb-2 text-gray-400" />
                                     <p className="text-sm text-gray-500">Nhấn để tải ảnh</p>
                                 </div>
                             )}
                             <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                         </label>
                     </div>

                     <button 
                        onClick={handleConfirmPayment}
                        disabled={!paymentProofImg}
                        className="w-full bg-purple-600 disabled:bg-gray-300 text-white py-3 rounded-xl font-bold hover:bg-purple-700 shadow-lg transition transform hover:scale-[1.02]"
                     >
                         Xác nhận Đã thanh toán
                     </button>
                </div>
            </div>
        )}

        {/* View Proof Modal */}
        {viewProof && (
             <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 backdrop-blur-sm" onClick={() => setViewProof(null)}>
                 <div className="bg-white p-4 rounded-lg max-w-lg w-full" onClick={e => e.stopPropagation()}>
                     <div className="flex justify-between items-center mb-3">
                         <div>
                             <h3 className="font-bold text-gray-800">Chứng từ thanh toán lương</h3>
                             <p className="text-xs text-gray-500">{viewProof.name} - {new Date(viewProof.date).toLocaleString('vi-VN')}</p>
                         </div>
                         <button onClick={() => setViewProof(null)}><X/></button>
                     </div>
                     <div className="bg-gray-100 rounded border p-2">
                         <img src={viewProof.img} alt="Bill" className="w-full max-h-[70vh] object-contain" />
                     </div>
                 </div>
             </div>
        )}

        {/* Edit Details Modal */}
        {editingRecord && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-lg w-96 shadow-xl">
                    <h3 className="text-lg font-bold mb-4 text-blue-700">Chỉnh sửa Lương: {editingRecord.employeeName}</h3>
                    <form onSubmit={handleSaveEdit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Tiền Thưởng</label>
                            <input 
                                type="number"
                                className="w-full border rounded p-2"
                                value={editingRecord.bonus}
                                onChange={e => setEditingRecord({...editingRecord, bonus: Number(e.target.value)})}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Lý do thưởng</label>
                            <input 
                                type="text"
                                className="w-full border rounded p-2"
                                placeholder="VD: Chuyên cần, Lễ tết..."
                                value={editingRecord.bonusReason}
                                onChange={e => setEditingRecord({...editingRecord, bonusReason: e.target.value})}
                            />
                        </div>
                        <div className="border-t pt-2">
                            <label className="block text-sm font-medium text-red-700">Tiền Phạt / Khấu trừ</label>
                            <input 
                                type="number"
                                className="w-full border rounded p-2 text-red-600"
                                value={editingRecord.penalty}
                                onChange={e => setEditingRecord({...editingRecord, penalty: Number(e.target.value)})}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Lý do phạt</label>
                            <input 
                                type="text"
                                className="w-full border rounded p-2"
                                placeholder="VD: Đi muộn, Làm hỏng đồ..."
                                value={editingRecord.penaltyReason}
                                onChange={e => setEditingRecord({...editingRecord, penaltyReason: e.target.value})}
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setEditingRecord(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Hủy</button>
                            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Lưu thay đổi</button>
                        </div>
                    </form>
                </div>
            </div>
        )}
    </div>
  );
};

export default PayrollManager;