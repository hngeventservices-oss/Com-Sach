import React, { useState, useEffect } from 'react';
import { Employee, Attendance, LeaveRequest } from '../types';
import * as storage from '../services/storageService';
import { Calendar as CalIcon, Check, X, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

interface Props {
  currentUser: Employee;
  initialParams?: { employeeId: string, month: string } | null;
}

const TimekeepingManager: React.FC<Props> = ({ currentUser, initialParams }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  
  // View State
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [viewEmployeeId, setViewEmployeeId] = useState(currentUser.id);
  const [isAdminView, setIsAdminView] = useState(currentUser.role === 'admin');

  // Leave Form State
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  useEffect(() => {
    refreshData();
  }, []);

  // Handle navigation params from other modules (e.g. Payroll Dispute)
  useEffect(() => {
      if (initialParams && initialParams.employeeId && initialParams.month) {
          // Set Employee View
          setViewEmployeeId(initialParams.employeeId);
          setIsAdminView(true); // Assuming admin is fixing it
          
          // Set Date View
          // initialParams.month format is 'YYYY-MM'
          const [year, month] = initialParams.month.split('-').map(Number);
          setSelectedMonth(new Date(year, month - 1, 1));
      }
  }, [initialParams]);

  const refreshData = () => {
    setEmployees(storage.getEmployees());
    setAttendance(storage.getAttendance());
    setLeaveRequests(storage.getLeaveRequests());
  };

  // Calendar Logic
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
    return { days, firstDay };
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(selectedMonth);
    newDate.setMonth(newDate.getMonth() + delta);
    setSelectedMonth(newDate);
  };

  // Actions
  const handleDayClick = (day: number) => {
    const dateStr = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const todayStr = new Date().toISOString().split('T')[0];

    // Determine target employee
    const targetEmpId = isAdminView ? viewEmployeeId : currentUser.id;

    // Admin can edit any day. Staff can only check-in today.
    if (!isAdminView && dateStr !== todayStr) {
        // If staff clicks future date -> Suggest leave request
        if (dateStr > todayStr) {
            setLeaveDate(dateStr);
            setShowLeaveModal(true);
        }
        return;
    }

    const existing = attendance.find(a => a.employeeId === targetEmpId && a.date === dateStr);
    
    if (existing) {
        // Toggle off if admin
        if (isAdminView) {
            storage.deleteAttendance(targetEmpId, dateStr);
        }
    } else {
        // Mark present
        storage.saveAttendance({
            id: Date.now().toString(),
            employeeId: targetEmpId,
            date: dateStr,
            status: 'present'
        });
    }
    refreshData();
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
      e.preventDefault();
      storage.addLeaveRequest({
          id: Date.now().toString(),
          employeeId: currentUser.id,
          date: leaveDate,
          reason: leaveReason,
          status: 'pending'
      });
      setShowLeaveModal(false);
      setLeaveReason('');
      refreshData();
      alert("Đã gửi đơn xin nghỉ!");
  };

  const handleApproveLeave = (req: LeaveRequest, approved: boolean) => {
      // Update request status
      const status = approved ? 'approved' : 'rejected';
      storage.updateLeaveRequest({ ...req, status });

      if (approved) {
          // If approved, add 'leave' record to attendance (Red color logic)
          storage.saveAttendance({
              id: Date.now().toString(),
              employeeId: req.employeeId,
              date: req.date,
              status: 'leave'
          });
      }
      refreshData();
  };

  // Render Calendar Grid
  const renderCalendar = () => {
    const { days, firstDay } = getDaysInMonth(selectedMonth);
    const blanks = Array(firstDay).fill(null);
    const daysArray = Array.from({ length: days }, (_, i) => i + 1);
    
    const targetEmpId = isAdminView ? viewEmployeeId : currentUser.id;

    return (
      <div className="grid grid-cols-7 gap-2 mt-4">
        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
          <div key={d} className="text-center font-bold text-gray-500 text-sm py-2">{d}</div>
        ))}
        {blanks.map((_, i) => <div key={`blank-${i}`} className="h-24 bg-gray-50 rounded-lg"></div>)}
        {daysArray.map(day => {
           const dateStr = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
           const record = attendance.find(a => a.employeeId === targetEmpId && a.date === dateStr);
           const leaveReq = leaveRequests.find(r => r.employeeId === targetEmpId && r.date === dateStr && r.status === 'pending');
           
           let bgClass = "bg-white border-gray-200 hover:border-blue-500 cursor-pointer";
           let content = "";
           
           if (record?.status === 'present') {
               bgClass = "bg-green-500 text-white border-green-600";
               content = "✓";
           } else if (record?.status === 'leave') {
               bgClass = "bg-red-500 text-white border-red-600";
               content = "Nghỉ";
           } else if (leaveReq) {
               bgClass = "bg-yellow-100 border-yellow-300 text-yellow-700";
               content = "Chờ duyệt";
           } else if (new Date(dateStr) < new Date(new Date().setHours(0,0,0,0))) {
               // Past days with no record
               bgClass = "bg-red-50 border-red-200 text-red-300";
               content = "x";
           }

           return (
             <div 
                key={day} 
                onClick={() => handleDayClick(day)}
                className={`h-24 border-2 rounded-lg p-2 flex flex-col justify-between transition-all ${bgClass}`}
             >
                <span className="font-semibold text-sm">{day}</span>
                <span className="self-center font-bold text-lg">{content}</span>
             </div>
           );
        })}
      </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <CalIcon className="w-6 h-6 text-blue-600" /> Hệ thống Chấm công
        </h2>
        
        {/* Controls */}
        <div className="flex items-center gap-4">
          {currentUser.role === 'admin' && (
             <select 
               className="p-2 border rounded"
               value={viewEmployeeId} 
               onChange={(e) => { setViewEmployeeId(e.target.value); setIsAdminView(true); }}
             >
                <option value={currentUser.id}>Của tôi</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
             </select>
          )}
          <div className="flex items-center bg-gray-100 rounded p-1">
             <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-white rounded"><ChevronLeft/></button>
             <span className="px-3 font-semibold text-gray-700">Tháng {selectedMonth.getMonth() + 1}/{selectedMonth.getFullYear()}</span>
             <button onClick={() => changeMonth(1)} className="p-1 hover:bg-white rounded"><ChevronRight/></button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Calendar */}
          <div className="lg:col-span-3">
             <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-500 italic">
                   {isAdminView ? `Đang xem lịch của: ${employees.find(e => e.id === viewEmployeeId)?.name}` : 'Lịch làm việc của bạn'}
                </span>
                {!isAdminView && (
                    <button 
                      onClick={() => { setLeaveDate(''); setShowLeaveModal(true); }}
                      className="text-sm bg-orange-100 text-orange-700 px-3 py-1 rounded hover:bg-orange-200"
                    >
                        + Xin nghỉ phép
                    </button>
                )}
             </div>
             {renderCalendar()}
             <div className="flex gap-4 mt-4 text-xs text-gray-600">
                <div className="flex items-center gap-1"><div className="w-4 h-4 bg-green-500 rounded"></div> Đi làm</div>
                <div className="flex items-center gap-1"><div className="w-4 h-4 bg-red-500 rounded"></div> Nghỉ phép / Vắng</div>
                <div className="flex items-center gap-1"><div className="w-4 h-4 bg-red-50 border border-red-200 rounded"></div> Chưa chấm</div>
             </div>
          </div>

          {/* Sidebar: Requests */}
          <div className="bg-gray-50 p-4 rounded-lg h-fit">
             <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                 <Clock className="w-4 h-4" /> Yêu cầu nghỉ phép
             </h3>
             <div className="space-y-3">
                 {/* Only show requests relevant to view */}
                 {leaveRequests
                    .filter(req => req.status === 'pending')
                    .filter(req => currentUser.role === 'admin' ? true : req.employeeId === currentUser.id)
                    .map(req => (
                        <div key={req.id} className="bg-white p-3 rounded shadow-sm border">
                            <div className="flex justify-between items-start">
                                <span className="font-bold text-sm text-gray-800">{req.date}</span>
                                {currentUser.role === 'admin' && (
                                    <div className="flex gap-1">
                                        <button onClick={() => handleApproveLeave(req, true)} className="bg-green-100 text-green-600 p-1 rounded hover:bg-green-200"><Check size={14}/></button>
                                        <button onClick={() => handleApproveLeave(req, false)} className="bg-red-100 text-red-600 p-1 rounded hover:bg-red-200"><X size={14}/></button>
                                    </div>
                                )}
                            </div>
                            {currentUser.role === 'admin' && <p className="text-xs font-semibold text-blue-600 mt-1">{employees.find(e => e.id === req.employeeId)?.name}</p>}
                            <p className="text-xs text-gray-500 mt-1">Lý do: {req.reason}</p>
                            {!isAdminView && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1 rounded mt-1 inline-block">Đang chờ duyệt</span>}
                        </div>
                    ))
                 }
                 {leaveRequests.filter(req => req.status === 'pending').length === 0 && (
                     <p className="text-center text-gray-400 text-xs py-4">Không có yêu cầu nào</p>
                 )}
             </div>
          </div>
      </div>

      {/* Leave Modal */}
      {showLeaveModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white p-6 rounded-lg w-96">
                  <h3 className="text-lg font-bold mb-4">Đăng ký nghỉ phép</h3>
                  <form onSubmit={handleSubmitLeave}>
                      <div className="mb-4">
                          <label className="block text-sm mb-1">Ngày nghỉ</label>
                          <input type="date" required className="w-full border p-2 rounded" 
                            value={leaveDate} onChange={e => setLeaveDate(e.target.value)} />
                      </div>
                      <div className="mb-4">
                          <label className="block text-sm mb-1">Lý do</label>
                          <textarea required className="w-full border p-2 rounded" 
                             value={leaveReason} onChange={e => setLeaveReason(e.target.value)}></textarea>
                      </div>
                      <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setShowLeaveModal(false)} className="px-4 py-2 text-gray-600">Hủy</button>
                          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Gửi yêu cầu</button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default TimekeepingManager;