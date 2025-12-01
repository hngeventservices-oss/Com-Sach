import React, { useState, useEffect } from 'react';
import { Employee, Position, Role, Permission } from '../types';
import * as storage from '../services/storageService';
import { Users, Trash2, Edit2, Save, X } from 'lucide-react';

const HRManager: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Employee>>({
    name: '', username: '', password: '', role: 'staff', position: Position.SERVER, baseSalary: 5000000,
    permissions: [], dob: '', address: '', idCard: '', idCardDate: ''
  });

  const PERMISSIONS_LIST: { key: Permission, label: string }[] = [
    { key: 'hr', label: 'Quản lý Nhân sự' },
    { key: 'timekeeping', label: 'Chấm công' },
    { key: 'payroll', label: 'Bảng lương' },
    { key: 'cost', label: 'Chi phí' },
    { key: 'inventory', label: 'Kho hàng' },
    { key: 'sales', label: 'Doanh thu' },
    { key: 'menu', label: 'Thực đơn' }
  ];

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setEmployees(storage.getEmployees());
  };

  const resetForm = () => {
    setFormData({
      name: '', username: '', password: '', role: 'staff', position: Position.SERVER, baseSalary: 5000000,
      permissions: [], dob: '', address: '', idCard: '', idCardDate: ''
    });
    setIsEditing(null);
    setShowForm(false);
  };

  const handleEdit = (emp: Employee) => {
    setFormData(emp);
    setIsEditing(emp.id);
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      storage.updateEmployee({ ...formData, id: isEditing } as Employee);
    } else {
      storage.addEmployee({ ...formData, id: Date.now().toString(), standardDays: 26 } as Employee);
    }
    resetForm();
    refreshData();
  };

  const handleDelete = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) {
      storage.deleteEmployee(id);
      refreshData();
    }
  };

  const togglePermission = (perm: Permission) => {
    const current = formData.permissions || [];
    if (current.includes(perm)) {
      setFormData({ ...formData, permissions: current.filter(p => p !== perm) });
    } else {
      setFormData({ ...formData, permissions: [...current, perm] });
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Users className="w-6 h-6 text-green-600" /> Quản lý Hồ sơ Nhân viên
        </h2>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className="bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-green-700">
            <Users className="w-4 h-4" /> Thêm nhân viên
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-gray-50 p-6 rounded-lg mb-8 border border-green-100">
          <div className="flex justify-between mb-4">
             <h3 className="text-lg font-bold text-gray-800">{isEditing ? 'Sửa thông tin' : 'Thêm nhân viên mới'}</h3>
             <button onClick={resetForm} className="text-gray-500 hover:text-red-500"><X/></button>
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Account Info */}
            <div className="space-y-3">
              <h4 className="font-semibold text-green-700 border-b pb-1">Thông tin đăng nhập & Vai trò</h4>
              <input type="text" placeholder="Họ và tên" required className="w-full p-2 border rounded" 
                value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Tên đăng nhập" required className="w-full p-2 border rounded" 
                  value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                <input type="text" placeholder="Mật khẩu" required className="w-full p-2 border rounded" 
                  value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select className="w-full p-2 border rounded" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as Role})}>
                  <option value="staff">Nhân viên</option>
                  <option value="admin">Quản trị (Admin)</option>
                </select>
                <select className="w-full p-2 border rounded" value={formData.position} onChange={e => setFormData({...formData, position: e.target.value as Position})}>
                  {Object.values(Position).map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <input type="number" placeholder="Lương cơ bản" required className="w-full p-2 border rounded" 
                  value={formData.baseSalary} onChange={e => setFormData({...formData, baseSalary: Number(e.target.value)})} />
            </div>

            {/* Personal Info */}
            <div className="space-y-3">
              <h4 className="font-semibold text-green-700 border-b pb-1">Thông tin cá nhân</h4>
              <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="text-xs text-gray-500">Ngày sinh</label>
                    <input type="date" className="w-full p-2 border rounded" 
                      value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} />
                 </div>
                 <div>
                    <label className="text-xs text-gray-500">Số CCCD</label>
                    <input type="text" className="w-full p-2 border rounded" 
                      value={formData.idCard} onChange={e => setFormData({...formData, idCard: e.target.value})} />
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="text-xs text-gray-500">Ngày cấp</label>
                    <input type="date" className="w-full p-2 border rounded" 
                      value={formData.idCardDate} onChange={e => setFormData({...formData, idCardDate: e.target.value})} />
                 </div>
                 <div>
                    <label className="text-xs text-gray-500">Địa chỉ</label>
                    <input type="text" className="w-full p-2 border rounded" 
                      value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                 </div>
              </div>
            </div>

            {/* Permissions */}
            <div className="md:col-span-2 mt-2">
              <h4 className="font-semibold text-green-700 border-b pb-1 mb-2">Phân quyền truy cập</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {PERMISSIONS_LIST.map(perm => (
                  <label key={perm.key} className="flex items-center space-x-2 bg-white p-2 border rounded cursor-pointer hover:bg-gray-50">
                    <input 
                      type="checkbox" 
                      checked={formData.permissions?.includes(perm.key)}
                      onChange={() => togglePermission(perm.key)}
                      className="rounded text-green-600 focus:ring-green-500"
                    />
                    <span className="text-sm">{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 flex gap-4 mt-4">
              <button type="submit" className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700 font-bold flex justify-center gap-2">
                 <Save className="w-5 h-5"/> Lưu thông tin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left text-sm bg-white">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3">Họ tên / Vị trí</th>
              <th className="p-3">Tài khoản</th>
              <th className="p-3">Thông tin cá nhân</th>
              <th className="p-3">Quyền hạn</th>
              <th className="p-3 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {employees.map(e => (
              <tr key={e.id} className="border-t hover:bg-gray-50">
                <td className="p-3">
                  <p className="font-bold text-gray-800">{e.name}</p>
                  <p className="text-xs text-gray-500">{e.position}</p>
                </td>
                <td className="p-3 text-gray-600">
                  <span className="block text-xs font-semibold">User: {e.username}</span>
                  <span className="block text-xs text-gray-400">Pass: {e.password}</span>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] uppercase ${e.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100'}`}>
                    {e.role}
                  </span>
                </td>
                <td className="p-3 text-xs">
                   <p><span className="text-gray-500">NS:</span> {e.dob || '--'}</p>
                   <p><span className="text-gray-500">CCCD:</span> {e.idCard || '--'}</p>
                   <p><span className="text-gray-500">ĐC:</span> {e.address || '--'}</p>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {e.permissions.map(p => (
                      <span key={p} className="bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded text-[10px]">
                        {PERMISSIONS_LIST.find(pl => pl.key === p)?.label || p}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-3 text-right">
                   <button onClick={() => handleEdit(e)} className="text-blue-600 hover:bg-blue-50 p-2 rounded mr-1">
                     <Edit2 size={16} />
                   </button>
                   <button onClick={() => handleDelete(e.id)} className="text-red-500 hover:bg-red-50 p-2 rounded">
                     <Trash2 size={16} />
                   </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HRManager;