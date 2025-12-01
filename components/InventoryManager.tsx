import React, { useState, useEffect } from 'react';
import { Warehouse, InventoryItem, ITEM_CATEGORIES, Employee, ProductDefinition } from '../types';
import * as storage from '../services/storageService';
import { Package, ArrowUpRight, ArrowDownLeft, Settings, Printer, Search, AlertTriangle, Save, Edit2, Plus, X, Lock, List } from 'lucide-react';

interface Props {
  currentUser: Employee;
}

const InventoryManager: React.FC<Props> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'report' | 'operations' | 'config'>('report');
  
  // Data State
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [productDefs, setProductDefs] = useState<ProductDefinition[]>([]);
  const [selectedWh, setSelectedWh] = useState('');
  
  // Alerts
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
  const [showLowStockModal, setShowLowStockModal] = useState(false);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Forms State
  const [operationMode, setOperationMode] = useState<'in' | 'out'>('in');
  const [opCategory, setOpCategory] = useState(ITEM_CATEGORIES[0]);
  const [opItemName, setOpItemName] = useState('');
  const [opQuantity, setOpQuantity] = useState(0);
  const [opUnit, setOpUnit] = useState('kg');

  // Warehouse Config State
  const [isEditingWh, setIsEditingWh] = useState<Warehouse | null>(null);
  const [whForm, setWhForm] = useState({ name: '', managerId: '' });

  // Product Definition Form
  const [defForm, setDefForm] = useState({ name: '', category: ITEM_CATEGORIES[0], unit: 'kg' });

  // Threshold Config State
  const [thresholdUpdates, setThresholdUpdates] = useState<{[key:string]: number}>({});

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    const whs = storage.getWarehouses();
    const inv = storage.getInventory();
    const emps = storage.getEmployees();
    const defs = storage.getProductDefinitions();
    setWarehouses(whs);
    setInventory(inv);
    setEmployees(emps);
    setProductDefs(defs);
    
    if (whs.length > 0 && !selectedWh) setSelectedWh(whs[0].id);

    // Check Alerts
    const alerts = inv.filter(i => i.quantity <= (i.minStockThreshold || 0));
    setLowStockItems(alerts);
    if (alerts.length > 0) setShowLowStockModal(true);
  };

  // --- PERMISSIONS LOGIC ---
  const currentWarehouseObj = warehouses.find(w => w.id === selectedWh);
  const hasWriteAccess = currentUser.role === 'admin' || (currentWarehouseObj && currentWarehouseObj.managerId === currentUser.id);

  // --- AUTO FILL LOGIC ---
  const handleOpItemNameChange = (val: string) => {
      setOpItemName(val);
      if (operationMode === 'in') {
          // Look up in definitions
          const def = productDefs.find(d => d.name.toLowerCase() === val.toLowerCase());
          if (def) {
              setOpCategory(def.category);
              setOpUnit(def.unit);
          }
      } else {
          // Export mode - Look up in inventory
          const item = inventory.find(i => i.warehouseId === selectedWh && i.name === val);
          if (item) {
              setOpUnit(item.unit);
              setOpCategory(item.category);
          }
      }
  };

  const handleOpCategoryChange = (val: string) => {
      setOpCategory(val);
      setOpItemName(''); // Reset item name when category changes to prevent mismatch
  };

  // --- ACTIONS ---

  const handlePrint = () => {
    window.print();
  };

  const handleOperation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasWriteAccess) return;
    if (!selectedWh || !opItemName || opQuantity <= 0) return;

    if (operationMode === 'in') {
        // Import
        storage.updateInventory(selectedWh, opCategory, opItemName, opUnit, opQuantity);
        alert("Đã nhập hàng thành công!");
    } else {
        // Export
        const item = inventory.find(i => i.warehouseId === selectedWh && i.name === opItemName);
        if (!item) {
             alert("Hàng hóa không tồn tại trong kho này!");
             return;
        }
        if (item.quantity < opQuantity) {
             alert(`Không đủ tồn kho! Hiện có: ${item.quantity} ${item.unit}`);
             return;
        }
        storage.updateInventory(selectedWh, item.category, opItemName, item.unit, -opQuantity);
        alert("Đã xuất hàng thành công!");
    }

    setOpItemName('');
    setOpQuantity(0);
    refreshData();
  };

  const handleSaveWarehouse = (e: React.FormEvent) => {
      e.preventDefault();
      const manager = employees.find(e => e.id === whForm.managerId);
      const managerName = manager ? manager.name : 'Unknown';

      if (isEditingWh) {
          storage.updateWarehouse({ ...isEditingWh, name: whForm.name, managerId: whForm.managerId, managerName });
      } else {
          storage.addWarehouse({
              id: Date.now().toString(),
              name: whForm.name,
              managerId: whForm.managerId,
              managerName
          });
      }
      setWhForm({ name: '', managerId: '' });
      setIsEditingWh(null);
      refreshData();
  };

  const handleAddDefinition = (e: React.FormEvent) => {
      e.preventDefault();
      storage.addProductDefinition({
          id: Date.now().toString(),
          name: defForm.name,
          category: defForm.category,
          unit: defForm.unit
      });
      setDefForm({ ...defForm, name: '' });
      refreshData();
  };

  const handleDeleteDefinition = (id: string) => {
      if(confirm('Xóa cấu hình này?')) {
          storage.deleteProductDefinition(id);
          refreshData();
      }
  };

  const handleSaveThresholds = () => {
      Object.keys(thresholdUpdates).forEach(id => {
          storage.updateItemThreshold(id, thresholdUpdates[id]);
      });
      setThresholdUpdates({});
      refreshData();
      alert("Đã cập nhật cấu hình định mức tồn kho!");
  };

  // --- FILTERS ---
  const filteredInventory = inventory.filter(i => {
      if (selectedWh && i.warehouseId !== selectedWh) return false;
      if (filterCategory && i.category !== filterCategory) return false;
      if (searchTerm && !i.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
  });

  const filteredDefinitions = productDefs.filter(d => d.category === opCategory);

  // --- RENDERERS ---

  const renderOperations = () => {
      if (!hasWriteAccess) {
          return (
              <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-10 flex flex-col items-center justify-center text-gray-500">
                  <Lock className="w-12 h-12 mb-4 text-gray-400" />
                  <h3 className="text-lg font-bold">Quyền hạn bị hạn chế</h3>
                  <p className="text-sm">Chỉ Quản lý của kho này ({currentWarehouseObj?.managerName}) mới có quyền Nhập / Xuất.</p>
              </div>
          );
      }

      return (
        <div className="bg-white p-6 rounded-lg shadow-sm border max-w-2xl mx-auto">
            <div className="flex gap-4 mb-6 justify-center">
                <button 
                    onClick={() => setOperationMode('in')}
                    className={`px-6 py-2 rounded-full font-bold flex items-center gap-2 ${operationMode === 'in' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                    <ArrowDownLeft /> Nhập Hàng
                </button>
                <button 
                    onClick={() => setOperationMode('out')}
                    className={`px-6 py-2 rounded-full font-bold flex items-center gap-2 ${operationMode === 'out' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                    <ArrowUpRight /> Xuất Hàng
                </button>
            </div>

            <form onSubmit={handleOperation} className="space-y-4">
                <div className="p-4 bg-gray-50 rounded border">
                    <h3 className="font-bold text-gray-700 mb-2">Kho đang thao tác</h3>
                    <select className="w-full p-2 border rounded" value={selectedWh} onChange={e => setSelectedWh(e.target.value)}>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Nhóm hàng</label>
                        <select className="w-full p-2 border rounded" value={opCategory} onChange={e => handleOpCategoryChange(e.target.value)}>
                            {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Tên hàng hóa</label>
                        {operationMode === 'out' ? (
                            <select className="w-full p-2 border rounded" value={opItemName} onChange={e => handleOpItemNameChange(e.target.value)}>
                                <option value="">-- Chọn hàng xuất --</option>
                                {inventory.filter(i => i.warehouseId === selectedWh && i.category === opCategory).map(i => (
                                    <option key={i.id} value={i.name}>{i.name} (Tồn: {i.quantity})</option>
                                ))}
                            </select>
                        ) : (
                            <div>
                                <select 
                                    className="w-full p-2 border rounded" 
                                    value={opItemName} 
                                    onChange={e => handleOpItemNameChange(e.target.value)}
                                >
                                    <option value="">-- Chọn hàng nhập --</option>
                                    {filteredDefinitions.map(d => (
                                        <option key={d.id} value={d.name}>{d.name}</option>
                                    ))}
                                </select>
                                {filteredDefinitions.length === 0 && (
                                    <p className="text-xs text-red-500 mt-1">Chưa có mẫu hàng. Vui lòng thêm trong Cấu hình.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Đơn vị tính {operationMode === 'in' && <span className="text-xs text-blue-500">(Tự động)</span>}</label>
                        <input type="text" className="w-full p-2 border rounded bg-gray-50" value={opUnit} onChange={e => setOpUnit(e.target.value)} disabled={operationMode === 'out'} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Số lượng</label>
                        <input type="number" step="0.1" className="w-full p-2 border rounded font-bold" value={opQuantity} onChange={e => setOpQuantity(Number(e.target.value))} />
                    </div>
                </div>

                <button className={`w-full py-3 rounded font-bold text-white shadow hover:opacity-90 transition ${operationMode === 'in' ? 'bg-blue-600' : 'bg-orange-600'}`}>
                    Xác nhận {operationMode === 'in' ? 'Nhập Kho' : 'Xuất Kho'}
                </button>
            </form>
        </div>
      );
  };

  const renderReport = () => (
      <div className="space-y-4">
          {/* Print Header */}
          <div className="hidden print:block text-center mb-6 border-b pb-4">
              <h1 className="text-2xl font-bold uppercase text-gray-800">Báo cáo tồn kho</h1>
              <p className="text-sm text-gray-500">
                  Ngày in: {new Date().toLocaleDateString('vi-VN')} | Người lập: {currentUser.name}
              </p>
              {selectedWh && (
                  <p className="text-sm font-bold mt-1">Kho: {warehouses.find(w => w.id === selectedWh)?.name}</p>
              )}
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 bg-gray-50 p-4 rounded-lg border items-end print:hidden">
               <div className="flex-1">
                   <label className="text-xs font-semibold text-gray-500 block mb-1">Tìm kiếm hàng hóa</label>
                   <div className="relative">
                       <Search className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
                       <input 
                          type="text" 
                          className="w-full pl-8 p-2 border rounded" 
                          placeholder="Tên hàng..." 
                          value={searchTerm}
                          onChange={e => setSearchTerm(e.target.value)}
                       />
                   </div>
               </div>
               <div className="w-full md:w-48">
                   <label className="text-xs font-semibold text-gray-500 block mb-1">Nhóm hàng</label>
                   <select className="w-full p-2 border rounded" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                       <option value="">Tất cả</option>
                       {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                   </select>
               </div>
               <div className="w-full md:w-48">
                   <label className="text-xs font-semibold text-gray-500 block mb-1">Kho hàng</label>
                   <select className="w-full p-2 border rounded" value={selectedWh} onChange={e => setSelectedWh(e.target.value)}>
                       {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                   </select>
               </div>
               <button onClick={handlePrint} className="bg-gray-700 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-gray-800 h-10">
                   <Printer size={16} /> In Báo Cáo
               </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border rounded-lg bg-white print:border-none print:shadow-none print:overflow-visible">
              <table className="w-full text-left text-sm">
                  <thead className="bg-gray-100 text-gray-700 uppercase text-xs print:bg-gray-200">
                      <tr>
                          <th className="p-3">Danh mục</th>
                          <th className="p-3">Tên hàng hóa</th>
                          <th className="p-3 text-center">ĐVT</th>
                          <th className="p-3 text-right">Tổng Nhập</th>
                          <th className="p-3 text-right">Tổng Xuất</th>
                          <th className="p-3 text-right">Tồn Kho</th>
                          <th className="p-3 text-center">Trạng thái</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y">
                      {filteredInventory.map(item => {
                          const isLow = item.quantity <= (item.minStockThreshold || 0);
                          return (
                              <tr key={item.id} className="hover:bg-gray-50">
                                  <td className="p-3 text-gray-600">{item.category}</td>
                                  <td className="p-3 font-semibold text-gray-800">{item.name}</td>
                                  <td className="p-3 text-center text-gray-500">{item.unit}</td>
                                  <td className="p-3 text-right text-blue-600 font-medium">{item.totalIn || 0}</td>
                                  <td className="p-3 text-right text-orange-600 font-medium">{item.totalOut || 0}</td>
                                  <td className="p-3 text-right font-bold text-gray-900 text-base">{item.quantity}</td>
                                  <td className="p-3 text-center">
                                      {isLow ? (
                                          <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold print:border print:border-red-500">
                                              <AlertTriangle size={12} /> Sắp hết
                                          </span>
                                      ) : (
                                          <span className="text-green-600 text-xs font-medium">Ổn định</span>
                                      )}
                                  </td>
                              </tr>
                          );
                      })}
                      {filteredInventory.length === 0 && (
                          <tr><td colSpan={7} className="p-8 text-center text-gray-400 italic">Không tìm thấy dữ liệu</td></tr>
                      )}
                  </tbody>
              </table>
          </div>
      </div>
  );

  const renderConfig = () => (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Warehouse Management - ADMIN ONLY */}
          {currentUser.role === 'admin' && (
              <div className="bg-white p-6 rounded-lg shadow-sm border h-fit">
                  <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                      <Settings className="w-5 h-5" /> Quản lý Kho bãi
                  </h3>
                  <form onSubmit={handleSaveWarehouse} className="bg-gray-50 p-4 rounded mb-4">
                      <h4 className="text-sm font-bold text-gray-700 mb-2">{isEditingWh ? 'Sửa thông tin Kho' : 'Thêm Kho Mới'}</h4>
                      <div className="space-y-3">
                          <input 
                              type="text" 
                              placeholder="Tên Kho (VD: Kho chính)" 
                              className="w-full p-2 border rounded" 
                              required
                              value={whForm.name}
                              onChange={e => setWhForm({...whForm, name: e.target.value})}
                          />
                          <select 
                              className="w-full p-2 border rounded"
                              required
                              value={whForm.managerId}
                              onChange={e => setWhForm({...whForm, managerId: e.target.value})}
                          >
                              <option value="">-- Chọn Người Quản Lý --</option>
                              {employees.map(emp => (
                                  <option key={emp.id} value={emp.id}>{emp.name} ({emp.position})</option>
                              ))}
                          </select>
                          <div className="flex gap-2">
                              <button className="flex-1 bg-purple-600 text-white py-2 rounded hover:bg-purple-700 font-medium">Lưu Kho</button>
                              {isEditingWh && (
                                  <button type="button" onClick={() => { setIsEditingWh(null); setWhForm({name:'', managerId:''})}} className="px-4 py-2 bg-gray-200 text-gray-600 rounded">Hủy</button>
                              )}
                          </div>
                      </div>
                  </form>
                  <div className="space-y-2">
                      {warehouses.map(w => (
                          <div key={w.id} className="flex justify-between items-center p-3 border rounded bg-white hover:bg-gray-50">
                              <div>
                                  <p className="font-bold text-gray-800">{w.name}</p>
                                  <p className="text-xs text-gray-500">Quản lý: {w.managerName}</p>
                              </div>
                              <button 
                                onClick={() => { setIsEditingWh(w); setWhForm({name: w.name, managerId: w.managerId}) }}
                                className="text-blue-600 hover:bg-blue-100 p-2 rounded"
                              >
                                  <Edit2 size={16} />
                              </button>
                          </div>
                      ))}
                  </div>
              </div>
          )}
          
          {/* Product Definitions Catalog - ADMIN or MANAGER */}
          {(hasWriteAccess || currentUser.role === 'admin') && (
            <div className="bg-white p-6 rounded-lg shadow-sm border h-fit">
                <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                    <List className="w-5 h-5 text-blue-600" /> Cấu hình Danh mục Hàng hóa
                </h3>
                <form onSubmit={handleAddDefinition} className="bg-blue-50 p-4 rounded mb-4">
                     <h4 className="text-sm font-bold text-blue-800 mb-2">Thêm Hàng hóa Mẫu</h4>
                     <div className="space-y-2">
                         <input 
                            type="text" required placeholder="Tên hàng (VD: Gạo ST25)" 
                            className="w-full p-2 border rounded"
                            value={defForm.name}
                            onChange={e => setDefForm({...defForm, name: e.target.value})}
                         />
                         <div className="flex gap-2">
                             <select 
                                className="w-2/3 p-2 border rounded"
                                value={defForm.category}
                                onChange={e => setDefForm({...defForm, category: e.target.value})}
                             >
                                 {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                             </select>
                             <input 
                                type="text" required placeholder="ĐVT" 
                                className="w-1/3 p-2 border rounded"
                                value={defForm.unit}
                                onChange={e => setDefForm({...defForm, unit: e.target.value})}
                             />
                         </div>
                         <button className="w-full bg-blue-600 text-white py-1 rounded text-sm font-bold">Thêm vào Danh mục</button>
                     </div>
                </form>
                <div className="max-h-[300px] overflow-y-auto space-y-1">
                    {productDefs.map(def => (
                        <div key={def.id} className="flex justify-between items-center p-2 border-b text-sm">
                            <div>
                                <span className="font-semibold">{def.name}</span>
                                <span className="text-xs text-gray-500 ml-2">({def.unit})</span>
                            </div>
                            <button onClick={() => handleDeleteDefinition(def.id)} className="text-red-400 hover:text-red-600"><X size={14}/></button>
                        </div>
                    ))}
                    {productDefs.length === 0 && <p className="text-center text-xs text-gray-400">Chưa có dữ liệu</p>}
                </div>
            </div>
          )}

          {/* Threshold Alert Config - MANAGER or ADMIN */}
          <div className="bg-white p-6 rounded-lg shadow-sm border">
               <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-600" /> Cấu hình Báo động Hết hàng
              </h3>
              
              <div className="mb-4">
                   <label className="text-sm font-semibold text-gray-600">Chọn kho cần cấu hình:</label>
                   <select className="w-full p-2 border rounded mt-1" value={selectedWh} onChange={e => setSelectedWh(e.target.value)}>
                       {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                   </select>
                   {!hasWriteAccess && (
                       <p className="text-xs text-red-500 mt-1 italic">Bạn chỉ có quyền xem, không thể chỉnh sửa cấu hình kho này.</p>
                   )}
              </div>

              <div className="max-h-[500px] overflow-y-auto border rounded divide-y">
                   <div className="bg-gray-100 p-2 grid grid-cols-12 gap-2 text-xs font-bold uppercase text-gray-600 sticky top-0">
                       <div className="col-span-6">Tên hàng hóa</div>
                       <div className="col-span-2 text-center">ĐVT</div>
                       <div className="col-span-4 text-center">Mức Báo Động</div>
                   </div>
                   {inventory.filter(i => i.warehouseId === selectedWh).map(item => (
                       <div key={item.id} className="p-2 grid grid-cols-12 gap-2 items-center hover:bg-gray-50 text-sm">
                           <div className="col-span-6 font-medium">
                               {item.name}
                               <span className="block text-xs text-gray-400 font-normal">{item.category}</span>
                           </div>
                           <div className="col-span-2 text-center text-gray-500">{item.unit}</div>
                           <div className="col-span-4">
                               <input 
                                  type="number" 
                                  className={`w-full p-1 border rounded text-center focus:ring-2 focus:ring-orange-500 ${!hasWriteAccess ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}`}
                                  placeholder={item.minStockThreshold?.toString() || '5'}
                                  onChange={(e) => hasWriteAccess && setThresholdUpdates(prev => ({...prev, [item.id]: Number(e.target.value)}))}
                                  disabled={!hasWriteAccess}
                               />
                           </div>
                       </div>
                   ))}
              </div>
              
              <div className="mt-4 pt-4 border-t flex justify-end">
                   {hasWriteAccess && Object.keys(thresholdUpdates).length > 0 && (
                       <button onClick={handleSaveThresholds} className="bg-green-600 text-white px-6 py-2 rounded font-bold shadow animate-bounce">
                           Lưu Cấu Hình ({Object.keys(thresholdUpdates).length})
                       </button>
                   )}
              </div>
          </div>
      </div>
  );

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm min-h-screen">
       <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4 gap-4 print:hidden">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
               <Package className="w-8 h-8 text-purple-600" /> Quản lý Kho Chuyên nghiệp
            </h2>
            
            {/* Tabs */}
            <div className="flex bg-gray-100 p-1 rounded-lg">
                <button 
                  onClick={() => setActiveTab('report')} 
                  className={`px-4 py-2 rounded font-medium transition ${activeTab === 'report' ? 'bg-white text-purple-700 shadow' : 'text-gray-500'}`}
                >
                    Tổng quan & Báo cáo
                </button>
                <button 
                  onClick={() => setActiveTab('operations')} 
                  className={`px-4 py-2 rounded font-medium transition ${activeTab === 'operations' ? 'bg-white text-purple-700 shadow' : 'text-gray-500'}`}
                >
                    Nhập / Xuất Kho
                </button>
                <button 
                  onClick={() => setActiveTab('config')} 
                  className={`px-4 py-2 rounded font-medium transition ${activeTab === 'config' ? 'bg-white text-purple-700 shadow' : 'text-gray-500'}`}
                >
                    Cấu hình
                </button>
            </div>
       </div>

       {/* Tab Content */}
       <div className="mt-4">
           {activeTab === 'report' && renderReport()}
           {activeTab === 'operations' && renderOperations()}
           {activeTab === 'config' && renderConfig()}
       </div>

       {/* Print Footer */}
       <div className="hidden print:block mt-8 text-center text-gray-500 text-xs">
            <p>Báo cáo tồn kho - In ngày {new Date().toLocaleDateString('vi-VN')}</p>
            <p>Hệ thống quản lý Cơm Sạch Pro</p>
       </div>

       {/* Low Stock Popup */}
       {showLowStockModal && hasWriteAccess && (
           <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 print:hidden">
               <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden animate-fade-in">
                   <div className="bg-red-600 p-4 flex justify-between items-center text-white">
                       <h3 className="font-bold text-lg flex items-center gap-2">
                           <AlertTriangle className="w-6 h-6 fill-white text-red-600" /> Cảnh Báo Hàng Sắp Hết
                       </h3>
                       <button onClick={() => setShowLowStockModal(false)} className="hover:bg-red-700 p-1 rounded"><X/></button>
                   </div>
                   <div className="p-6">
                       <p className="text-gray-600 mb-4">Các mặt hàng sau đây đang có số lượng tồn kho dưới mức quy định, vui lòng nhập hàng bổ sung:</p>
                       <div className="max-h-60 overflow-y-auto bg-red-50 rounded border border-red-100">
                           <table className="w-full text-sm text-left">
                               <thead className="bg-red-100 text-red-800">
                                   <tr>
                                       <th className="p-2">Hàng hóa</th>
                                       <th className="p-2 text-right">Tồn hiện tại</th>
                                       <th className="p-2 text-right">Định mức</th>
                                   </tr>
                               </thead>
                               <tbody>
                                   {lowStockItems.map(item => (
                                       <tr key={item.id} className="border-b border-red-100 last:border-0">
                                           <td className="p-2 font-medium text-gray-800">{item.name}</td>
                                           <td className="p-2 text-right font-bold text-red-600">{item.quantity} {item.unit}</td>
                                           <td className="p-2 text-right text-gray-500">{item.minStockThreshold}</td>
                                       </tr>
                                   ))}
                               </tbody>
                           </table>
                       </div>
                       <div className="mt-6 flex justify-end">
                           <button 
                             onClick={() => { setShowLowStockModal(false); setActiveTab('operations'); setOperationMode('in'); }}
                             className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700"
                           >
                               Nhập Hàng Ngay
                           </button>
                       </div>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default InventoryManager;