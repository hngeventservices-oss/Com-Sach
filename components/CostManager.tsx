import React, { useState, useEffect } from 'react';
import { Expense, ITEM_CATEGORIES, FIXED_COST_CATEGORIES, Warehouse, ProductDefinition, Supplier, PaymentMethod } from '../types';
import * as storage from '../services/storageService';
import { TrendingUp, AlertTriangle, ShoppingCart, User, Building2, Printer, Search, Filter, Zap, Home, CreditCard, Banknote } from 'lucide-react';

const CostManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'input' | 'fixed'>('input');
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [productDefs, setProductDefs] = useState<ProductDefinition[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7));

  // Input Cost Form State
  const [warehouseId, setWarehouseId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [itemName, setItemName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState(0);
  const [isPaid, setIsPaid] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [warning, setWarning] = useState<string | null>(null);

  // Fixed Cost Form State
  const [fixedCategory, setFixedCategory] = useState(FIXED_COST_CATEGORIES[0]);
  const [fixedAmount, setFixedAmount] = useState(0);
  const [fixedNote, setFixedNote] = useState('');
  const [fixedPaid, setFixedPaid] = useState(true);
  const [fixedPaymentMethod, setFixedPaymentMethod] = useState<PaymentMethod>('transfer');
  const [fixedDate, setFixedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setExpenses(storage.getExpenses());
    const whs = storage.getWarehouses();
    const defs = storage.getProductDefinitions();
    setWarehouses(whs);
    setProductDefs(defs);
    setSuppliers(storage.getSuppliers());
    if (whs.length > 0 && !warehouseId) setWarehouseId(whs[0].id);
  };

  const handlePriceCheck = () => {
    if (!itemName || totalAmount <= 0) return;
    const currentUnitPrice = totalAmount / quantity;
    
    // Find last entry of this item
    const sorted = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastEntry = sorted.find(e => e.type === 'input' && e.itemName.toLowerCase() === itemName.toLowerCase() && e.unit === unit);

    if (lastEntry && lastEntry.unitPrice) {
      if (currentUnitPrice > lastEntry.unitPrice) {
        const diff = currentUnitPrice - lastEntry.unitPrice;
        const percent = ((diff / lastEntry.unitPrice) * 100).toFixed(1);
        setWarning(`Cảnh báo: Giá tăng ${percent}% so với lần nhập trước (${lastEntry.unitPrice.toLocaleString()}/ ${unit})`);
      } else {
        setWarning(null);
      }
    } else {
      setWarning(null);
    }
  };

  useEffect(() => {
    if (activeTab === 'input') handlePriceCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalAmount, quantity, itemName]);

  const handleCategoryChange = (val: string) => {
      setCategory(val);
      setItemName('');
  };

  const handleItemNameChange = (val: string) => {
      setItemName(val);
      const def = productDefs.find(p => p.name === val && p.category === category);
      if (def) {
          setUnit(def.unit);
      }
  };

  const handleSubmitInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseId) {
      alert("Vui lòng tạo kho trước!");
      return;
    }
    if (!itemName) {
        alert("Vui lòng chọn hàng hóa!");
        return;
    }

    const newExpense: Expense = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      type: 'input',
      warehouseId,
      supplierId: supplierId || undefined,
      category,
      itemName,
      unit,
      quantity,
      totalAmount,
      unitPrice: totalAmount / quantity,
      isPaid,
      paymentMethod: isPaid ? paymentMethod : undefined
    };

    storage.addExpense(newExpense);
    setItemName('');
    setTotalAmount(0);
    setQuantity(1);
    setWarning(null);
    setIsPaid(true); 
    refreshData();
  };

  const handleSubmitFixed = (e: React.FormEvent) => {
      e.preventDefault();
      
      const newExpense: Expense = {
          id: Date.now().toString(),
          date: fixedDate,
          type: 'fixed',
          category: fixedCategory,
          itemName: fixedCategory, // Use category as item name for display
          totalAmount: fixedAmount,
          isPaid: fixedPaid,
          paymentMethod: fixedPaid ? fixedPaymentMethod : undefined,
          note: fixedNote
      };

      storage.addExpense(newExpense);
      setFixedAmount(0);
      setFixedNote('');
      setFixedPaid(true);
      refreshData();
  };

  const handlePrint = () => {
      // Timeout ensures React renders updates before print dialog opens
      setTimeout(() => {
          window.print();
      }, 100);
  };

  const filteredProducts = productDefs.filter(p => p.category === category);

  const getSupplierName = (id?: string) => {
      if (!id) return '--';
      const s = suppliers.find(sup => sup.id === id);
      if (!s) return 'Unknown';
      return s.type === 'individual' ? s.name : s.companyName;
  };

  // Filter Expenses Logic
  const filteredExpenses = expenses
    .filter(ex => ex.date.startsWith(filterMonth)) // Filter by Month first
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .filter(ex => {
        const matchSearch = ex.itemName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            getSupplierName(ex.supplierId).toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' ? true : 
                            statusFilter === 'paid' ? ex.isPaid : !ex.isPaid;
        return matchSearch && matchStatus;
    });
    
  // Calculate Totals for Print Report
  const totalInputCost = filteredExpenses.filter(e => !e.type || e.type === 'input').reduce((sum, e) => sum + e.totalAmount, 0);
  const totalFixedCost = filteredExpenses.filter(e => e.type === 'fixed').reduce((sum, e) => sum + e.totalAmount, 0);
  const totalReport = totalInputCost + totalFixedCost;

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm print:shadow-none print:p-0">
      <div className="flex justify-between items-center mb-6 print:hidden">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-600" /> Quản lý Chi phí
          </h2>
          <div className="flex items-center gap-3">
              <input 
                 type="month" 
                 className="p-2 border rounded print:hidden"
                 value={filterMonth}
                 onChange={e => setFilterMonth(e.target.value)}
              />
              <button 
                  type="button"
                  onClick={handlePrint} 
                  className="bg-gray-800 text-white px-5 py-2 rounded flex items-center gap-2 hover:bg-gray-900 shadow-sm print:hidden"
              >
                  <Printer size={18} /> In Báo Cáo
              </button>
          </div>
      </div>

      {/* Tabs - Hidden on Print */}
      <div className="flex bg-gray-100 p-1 rounded-lg mb-6 w-fit print:hidden">
          <button 
             onClick={() => setActiveTab('input')}
             className={`px-4 py-2 rounded font-medium flex items-center gap-2 ${activeTab === 'input' ? 'bg-white text-blue-700 shadow' : 'text-gray-500'}`}
          >
             <ShoppingCart size={16}/> Chi phí Mua sắm
          </button>
          <button 
             onClick={() => setActiveTab('fixed')}
             className={`px-4 py-2 rounded font-medium flex items-center gap-2 ${activeTab === 'fixed' ? 'bg-white text-orange-700 shadow' : 'text-gray-500'}`}
          >
             <Home size={16}/> Chi phí Cố định
          </button>
      </div>

      {/* Print Header - Visible ONLY on Print */}
      <div className="hidden print:block text-center mb-8 border-b-2 border-black pb-4">
          <h1 className="text-3xl font-bold uppercase text-black">BÁO CÁO TỔNG HỢP CHI PHÍ</h1>
          <p className="text-sm font-semibold mt-2">Kỳ báo cáo: Tháng {filterMonth}</p>
          <p className="text-xs italic">Ngày in: {new Date().toLocaleString('vi-VN')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 print:block">
        {/* Input Form - Hidden on Print */}
        <div className="bg-white border p-6 rounded-lg h-fit print:hidden shadow-sm">
            {activeTab === 'input' ? (
                <>
                  <h3 className="text-lg font-semibold mb-4 text-blue-800 flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5"/> Nhập hóa đơn mua hàng
                  </h3>
                  <form onSubmit={handleSubmitInput} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="block text-sm font-medium">Kho nhập</label>
                          <select className="w-full p-2 border rounded mt-1" value={warehouseId} onChange={e => setWarehouseId(e.target.value)}>
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium">Nhà Cung Cấp</label>
                          <select className="w-full p-2 border rounded mt-1" value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                            <option value="">-- Chọn NCC (Tùy chọn) --</option>
                            {suppliers.map(s => (
                                <option key={s.id} value={s.id}>
                                    {s.type === 'individual' ? s.name : s.companyName} ({s.ratingPrice}★ Giá)
                                </option>
                            ))}
                          </select>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium">Danh mục</label>
                        <select className="w-full p-2 border rounded mt-1" value={category} onChange={e => handleCategoryChange(e.target.value)}>
                          {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium">Tên hàng hóa</label>
                        <select 
                            className="w-full p-2 border rounded mt-1" 
                            value={itemName} 
                            onChange={e => handleItemNameChange(e.target.value)}
                            required
                        >
                            <option value="">-- Chọn hàng --</option>
                            {filteredProducts.map(p => (
                                <option key={p.id} value={p.name}>{p.name}</option>
                            ))}
                        </select>
                        {filteredProducts.length === 0 && (
                            <p className="text-xs text-red-500 mt-1">Chưa có mẫu hàng hóa.</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                         <label className="block text-sm font-medium">Đơn vị tính</label>
                         <input type="text" required className="w-full p-2 border rounded mt-1 bg-gray-100" value={unit} onChange={e => setUnit(e.target.value)} placeholder="kg, lít..." />
                      </div>
                      <div>
                         <label className="block text-sm font-medium">Số lượng</label>
                         <input type="number" required min="0.1" step="0.1" className="w-full p-2 border rounded mt-1" value={quantity} onChange={e => setQuantity(Number(e.target.value))} />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium">Tổng tiền thanh toán</label>
                      <input type="number" required min="0" className="w-full p-2 border rounded mt-1 font-bold text-blue-700" value={totalAmount} onChange={e => setTotalAmount(Number(e.target.value))} />
                    </div>

                    <div className="bg-gray-50 p-3 rounded border space-y-3">
                        <div className="flex items-center gap-2">
                            <input 
                                type="checkbox" 
                                id="paidCheck" 
                                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                checked={isPaid}
                                onChange={e => setIsPaid(e.target.checked)}
                            />
                            <label htmlFor="paidCheck" className="text-sm font-semibold text-gray-700 cursor-pointer select-none">
                                Đã thanh toán
                            </label>
                        </div>
                        {isPaid && (
                            <div className="flex gap-4">
                                <label className="flex items-center gap-1 cursor-pointer">
                                    <input 
                                      type="radio" 
                                      name="paymentMethod" 
                                      checked={paymentMethod === 'transfer'} 
                                      onChange={() => setPaymentMethod('transfer')}
                                      className="text-blue-600"
                                    />
                                    <span className="text-sm">Chuyển khoản</span>
                                </label>
                                <label className="flex items-center gap-1 cursor-pointer">
                                    <input 
                                      type="radio" 
                                      name="paymentMethod" 
                                      checked={paymentMethod === 'cash'} 
                                      onChange={() => setPaymentMethod('cash')}
                                      className="text-blue-600"
                                    />
                                    <span className="text-sm">Tiền mặt</span>
                                </label>
                            </div>
                        )}
                    </div>

                    {warning && (
                      <div className="bg-red-100 text-red-700 p-3 rounded flex items-start gap-2 text-sm animate-pulse">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <span>{warning}</span>
                      </div>
                    )}

                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded font-semibold hover:bg-blue-700 shadow transition">
                      Lưu & Nhập kho
                    </button>
                  </form>
                </>
            ) : (
                <>
                   <h3 className="text-lg font-semibold mb-4 text-orange-800 flex items-center gap-2">
                       <Home className="w-5 h-5"/> Nhập Chi phí Cố định
                   </h3>
                   <form onSubmit={handleSubmitFixed} className="space-y-4">
                       <div>
                           <label className="block text-sm font-medium">Ngày chi</label>
                           <input 
                              type="date" 
                              required 
                              className="w-full p-2 border rounded mt-1"
                              value={fixedDate}
                              onChange={e => setFixedDate(e.target.value)}
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium">Loại chi phí</label>
                           <select 
                              className="w-full p-2 border rounded mt-1"
                              value={fixedCategory}
                              onChange={e => setFixedCategory(e.target.value)}
                           >
                               {FIXED_COST_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                           </select>
                       </div>
                       <div>
                           <label className="block text-sm font-medium">Số tiền</label>
                           <input 
                              type="number" 
                              required 
                              min="0"
                              className="w-full p-2 border rounded mt-1 font-bold text-orange-700"
                              value={fixedAmount}
                              onChange={e => setFixedAmount(Number(e.target.value))}
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-medium">Ghi chú / Diễn giải</label>
                           <textarea 
                              className="w-full p-2 border rounded mt-1"
                              rows={3}
                              placeholder="Chi tiết hóa đơn..."
                              value={fixedNote}
                              onChange={e => setFixedNote(e.target.value)}
                           ></textarea>
                       </div>
                       
                       <div className="bg-gray-50 p-3 rounded border space-y-3">
                            <div className="flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    id="fixedPaidCheck" 
                                    className="w-5 h-5 text-orange-600 rounded focus:ring-orange-500"
                                    checked={fixedPaid}
                                    onChange={e => setFixedPaid(e.target.checked)}
                                />
                                <label htmlFor="fixedPaidCheck" className="text-sm font-semibold text-gray-700 cursor-pointer select-none">
                                    Đã thanh toán
                                </label>
                            </div>
                            {fixedPaid && (
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-1 cursor-pointer">
                                        <input 
                                          type="radio" 
                                          name="fixedPaymentMethod" 
                                          checked={fixedPaymentMethod === 'transfer'} 
                                          onChange={() => setFixedPaymentMethod('transfer')}
                                          className="text-orange-600"
                                        />
                                        <span className="text-sm">Chuyển khoản</span>
                                    </label>
                                    <label className="flex items-center gap-1 cursor-pointer">
                                        <input 
                                          type="radio" 
                                          name="fixedPaymentMethod" 
                                          checked={fixedPaymentMethod === 'cash'} 
                                          onChange={() => setFixedPaymentMethod('cash')}
                                          className="text-orange-600"
                                        />
                                        <span className="text-sm">Tiền mặt</span>
                                    </label>
                                </div>
                            )}
                        </div>

                       <button type="submit" className="w-full bg-orange-600 text-white py-3 rounded font-semibold hover:bg-orange-700 shadow transition">
                          Lưu Chi Phí
                        </button>
                   </form>
                </>
            )}
        </div>

        {/* History Table - Unified */}
        <div className="lg:col-span-2 print:col-span-3 print:w-full print:block">
           <h3 className="text-lg font-semibold mb-4 text-gray-700 print:hidden">Lịch sử chi tiêu (Tháng {filterMonth})</h3>
           
           {/* Filters - Hidden on Print */}
           <div className="flex gap-2 mb-4 print:hidden">
                <div className="flex-1 relative">
                    <Search className="absolute left-2 top-2.5 text-gray-400 w-4 h-4"/>
                    <input 
                        type="text" 
                        placeholder="Tìm tên, ghi chú..." 
                        className="w-full pl-8 p-2 border rounded text-sm"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="w-40 relative">
                     <Filter className="absolute left-2 top-2.5 text-gray-400 w-4 h-4"/>
                     <select 
                        className="w-full pl-8 p-2 border rounded text-sm appearance-none"
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value as any)}
                     >
                         <option value="all">Tất cả TT</option>
                         <option value="paid">Đã trả</option>
                         <option value="unpaid">Chưa trả</option>
                     </select>
                </div>
           </div>

           {/* Table */}
           <div className="overflow-x-auto bg-white border rounded-lg print:border-2 print:border-black print:overflow-visible">
             <table className="w-full text-left text-sm">
               <thead className="print:table-header-group">
                 <tr className="bg-gray-100 border-b print:bg-gray-200 print:border-black print:text-black">
                   <th className="p-3 border-r print:border-black">Ngày</th>
                   <th className="p-3 border-r print:border-black">Loại</th>
                   <th className="p-3 border-r print:border-black">Nội dung / Hàng hóa</th>
                   <th className="p-3 border-r print:border-black">Chi tiết</th>
                   <th className="p-3 text-right border-r print:border-black">Thành tiền</th>
                   <th className="p-3 text-center">TT</th>
                 </tr>
               </thead>
               <tbody>
                 {filteredExpenses.map(ex => (
                   <tr key={ex.id} className="border-b hover:bg-gray-50 print:border-black print:hover:bg-white">
                     <td className="p-3 whitespace-nowrap border-r print:border-black">{new Date(ex.date).toLocaleDateString('vi-VN')}</td>
                     <td className="p-3 border-r print:border-black">
                         {(!ex.type || ex.type === 'input') ? (
                             <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold print:bg-transparent print:text-black print:border print:border-black">MUA SẮM</span>
                         ) : (
                             <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded text-[10px] font-bold print:bg-transparent print:text-black print:border print:border-black">CỐ ĐỊNH</span>
                         )}
                     </td>
                     <td className="p-3 border-r print:border-black">
                       <p className="font-medium print:font-bold">{ex.itemName}</p>
                       <p className="text-xs text-gray-500 print:text-black">{ex.category}</p>
                       {ex.note && <p className="text-[10px] text-gray-500 italic mt-1 print:text-black">{ex.note}</p>}
                     </td>
                     <td className="p-3 text-xs text-gray-600 border-r print:border-black print:text-black">
                         {(!ex.type || ex.type === 'input') ? (
                             <span>{ex.quantity} {ex.unit} x {ex.unitPrice?.toLocaleString()}</span>
                         ) : (
                             <span>{ex.note || '-'}</span>
                         )}
                         {ex.supplierId && <div className="text-[10px] text-gray-400 print:text-black">{getSupplierName(ex.supplierId)}</div>}
                     </td>
                     <td className="p-3 text-right font-bold text-gray-800 border-r print:border-black print:text-black">{ex.totalAmount.toLocaleString()}</td>
                     <td className="p-3 text-center">
                         {ex.isPaid ? (
                             <div className="flex flex-col items-center">
                                 <CheckCircleIcon className="w-4 h-4 text-green-500 print:hidden" />
                                 <span className="text-[10px] text-gray-500 uppercase print:text-black">{ex.paymentMethod === 'cash' ? 'Tiền mặt' : 'CK'}</span>
                             </div>
                         ) : (
                             <span className="inline-block px-1.5 py-0.5 rounded bg-red-100 text-red-600 text-[10px] font-bold whitespace-nowrap print:text-black print:border print:border-black">
                                 Nợ
                             </span>
                         )}
                     </td>
                   </tr>
                 ))}
                 {filteredExpenses.length === 0 && (
                   <tr>
                     <td colSpan={6} className="p-8 text-center text-gray-400">Không tìm thấy dữ liệu tháng {filterMonth}</td>
                   </tr>
                 )}
               </tbody>
               <tfoot>
                   <tr className="bg-gray-50 font-bold border-t print:bg-white print:border-t-2 print:border-black">
                       <td colSpan={4} className="p-3 text-right text-gray-600 print:text-black uppercase">Tổng cộng:</td>
                       <td className="p-3 text-right text-blue-700 text-lg print:text-black">
                           {filteredExpenses.reduce((sum, e) => sum + e.totalAmount, 0).toLocaleString()}
                       </td>
                       <td></td>
                   </tr>
               </tfoot>
             </table>
           </div>

           {/* Summary Section - Print Only */}
            <div className="hidden print:flex justify-between mt-6 pt-4 border-t-2 border-black">
               <div className="w-1/2">
                    <h4 className="font-bold underline mb-2 uppercase">Tổng hợp chi phí:</h4>
                    <p className="flex justify-between w-64 border-b border-dotted py-1">
                        <span>Chi phí mua sắm:</span> 
                        <span className="font-bold">{totalInputCost.toLocaleString()} đ</span>
                    </p>
                    <p className="flex justify-between w-64 border-b border-dotted py-1">
                        <span>Chi phí cố định:</span> 
                        <span className="font-bold">{totalFixedCost.toLocaleString()} đ</span>
                    </p>
                    <p className="flex justify-between w-64 border-b border-dotted py-1 text-lg">
                        <span className="font-bold">Tổng cộng:</span> 
                        <span className="font-bold">{totalReport.toLocaleString()} đ</span>
                    </p>
               </div>
            </div>

            {/* Signature Section - Print Only */}
            <div className="hidden print:flex justify-between mt-12 px-10">
                <div className="text-center">
                    <p className="font-bold uppercase">Người lập phiếu</p>
                    <p className="text-xs italic">(Ký, ghi rõ họ tên)</p>
                    <div className="h-20"></div>
                </div>
                <div className="text-center">
                    <p className="font-bold uppercase">Kế toán / Quản lý</p>
                    <p className="text-xs italic">(Duyệt, ký đóng dấu)</p>
                    <div className="h-20"></div>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

// Helper Icon
function CheckCircleIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
  )
}

export default CostManager;