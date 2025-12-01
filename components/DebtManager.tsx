import React, { useState, useEffect } from 'react';
import { Supplier, Expense, BANKS } from '../types';
import * as storage from '../services/storageService';
import { Wallet, Search, CreditCard, ChevronRight, Upload, CheckCircle, X, Loader2, Image as ImageIcon } from 'lucide-react';

interface Props {
  initialSupplierId?: string;
}

const DebtManager: React.FC<Props> = ({ initialSupplierId }) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(initialSupplierId || null);
  const [searchTerm, setSearchTerm] = useState('');

  // Payment Modal State
  const [payingExpense, setPayingExpense] = useState<Expense | null>(null);
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
      if (initialSupplierId) setSelectedSupplierId(initialSupplierId);
  }, [initialSupplierId]);

  const refreshData = () => {
    setSuppliers(storage.getSuppliers());
    setExpenses(storage.getExpenses());
  };

  const getSupplierDebt = (supId: string) => {
    return expenses
      .filter(e => e.supplierId === supId && !e.isPaid)
      .reduce((sum, e) => sum + e.totalAmount, 0);
  };

  const getSupplierName = (s: Supplier) => s.type === 'individual' ? s.name : s.companyName;

  const filteredSuppliers = suppliers.filter(s => {
    const debt = getSupplierDebt(s.id);
    const matchesSearch = getSupplierName(s)?.toLowerCase().includes(searchTerm.toLowerCase());
    return debt > 0 && matchesSearch; // Only show suppliers with debt matching search
  });

  // Actions
  const handleInitiatePayment = (expense: Expense) => {
    const sup = suppliers.find(s => s.id === expense.supplierId);
    if (!sup?.bankBin || !sup?.bankNumber) {
        alert("Nhà cung cấp này chưa có thông tin ngân hàng. Vui lòng cập nhật trong module NCC.");
        return;
    }
    setPayingExpense(expense);
    setProofImage(null);
    setShowQRModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = () => {
          setProofImage(reader.result as string);
      };
      reader.readAsDataURL(file);
  };

  const handleConfirmPayment = () => {
      if (!payingExpense || !proofImage) return;
      
      const updatedExpense: Expense = {
          ...payingExpense,
          isPaid: true,
          proofImage: proofImage
      };
      
      storage.updateExpense(updatedExpense);
      refreshData();
      setShowQRModal(false);
      setPayingExpense(null);
      setProofImage(null);
  };

  // QR Logic
  const getQRUrl = () => {
      if (!payingExpense) return '';
      const sup = suppliers.find(s => s.id === payingExpense.supplierId);
      if (!sup) return '';
      
      const desc = encodeURIComponent(`TT ${payingExpense.itemName} ${payingExpense.date.split('T')[0]}`);
      return `https://img.vietqr.io/image/${sup.bankBin}-${sup.bankNumber}-compact2.png?amount=${payingExpense.totalAmount}&addInfo=${desc}&accountName=${encodeURIComponent(sup.bankOwner || '')}`;
  };

  const selectedSupplier = suppliers.find(s => s.id === selectedSupplierId);
  const supplierExpenses = expenses.filter(e => e.supplierId === selectedSupplierId && !e.isPaid);

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm min-h-[85vh] flex flex-col md:flex-row gap-6">
       {/* Left: Supplier List */}
       <div className="w-full md:w-1/3 bg-gray-50 border-r pr-4 rounded-l-lg p-4">
           <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
               <Wallet className="text-red-600" /> Công Nợ NCC
           </h2>
           
           <div className="relative mb-4">
               <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
               <input 
                 type="text" 
                 placeholder="Tìm nhà cung cấp..." 
                 className="w-full pl-9 p-2 border rounded shadow-sm focus:ring-1 focus:ring-red-500 outline-none"
                 value={searchTerm}
                 onChange={e => setSearchTerm(e.target.value)}
               />
           </div>

           <div className="space-y-2 max-h-[600px] overflow-y-auto">
               {filteredSuppliers.map(s => (
                   <div 
                     key={s.id} 
                     onClick={() => setSelectedSupplierId(s.id)}
                     className={`p-3 rounded-lg cursor-pointer transition border ${selectedSupplierId === s.id ? 'bg-white border-red-500 shadow-md' : 'bg-white border-gray-200 hover:border-red-300'}`}
                   >
                       <div className="flex justify-between items-center">
                           <div>
                               <p className="font-bold text-gray-800">{getSupplierName(s)}</p>
                               <p className="text-xs text-gray-500">{s.phone || s.companyPhone}</p>
                           </div>
                           <ChevronRight className={`w-4 h-4 text-gray-400 ${selectedSupplierId === s.id ? 'text-red-500' : ''}`}/>
                       </div>
                       <div className="mt-2 pt-2 border-t border-dashed flex justify-between items-center">
                           <span className="text-xs text-gray-500">Tổng nợ:</span>
                           <span className="font-bold text-red-600">{getSupplierDebt(s.id).toLocaleString()} đ</span>
                       </div>
                   </div>
               ))}
               {filteredSuppliers.length === 0 && (
                   <p className="text-center text-gray-400 text-sm mt-4">Không có công nợ nào.</p>
               )}
           </div>
       </div>

       {/* Right: Details & Payment */}
       <div className="flex-1">
           {selectedSupplier ? (
               <>
                  <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex justify-between items-center">
                      <div>
                          <h3 className="font-bold text-lg text-gray-800">{getSupplierName(selectedSupplier)}</h3>
                          <div className="text-sm text-gray-600 flex gap-4 mt-1">
                              <span><CreditCard className="inline w-3 h-3"/> {BANKS.find(b => b.bin === selectedSupplier.bankBin)?.name}: {selectedSupplier.bankNumber}</span>
                              <span className="uppercase">{selectedSupplier.bankOwner}</span>
                          </div>
                      </div>
                      <div className="text-right">
                          <p className="text-xs text-gray-500">Tổng cần trả</p>
                          <p className="text-2xl font-bold text-red-600">{getSupplierDebt(selectedSupplier.id).toLocaleString()} đ</p>
                      </div>
                  </div>

                  <h4 className="font-bold text-gray-700 mb-3">Danh sách phiếu nhập chưa thanh toán</h4>
                  <div className="overflow-x-auto border rounded-lg">
                      <table className="w-full text-left text-sm">
                          <thead className="bg-gray-100 text-gray-600">
                              <tr>
                                  <th className="p-3">Ngày</th>
                                  <th className="p-3">Mặt hàng</th>
                                  <th className="p-3">Số lượng</th>
                                  <th className="p-3 text-right">Thành tiền</th>
                                  <th className="p-3 text-center">Tác vụ</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y">
                              {supplierExpenses.map(ex => (
                                  <tr key={ex.id} className="hover:bg-gray-50">
                                      <td className="p-3">{new Date(ex.date).toLocaleDateString('vi-VN')}</td>
                                      <td className="p-3 font-medium">{ex.itemName}</td>
                                      <td className="p-3">{ex.quantity} {ex.unit}</td>
                                      <td className="p-3 text-right font-bold text-gray-800">{ex.totalAmount.toLocaleString()} đ</td>
                                      <td className="p-3 text-center">
                                          <button 
                                            onClick={() => handleInitiatePayment(ex)}
                                            className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-blue-700 shadow-sm flex items-center gap-1 mx-auto"
                                          >
                                              <CreditCard size={12}/> Duyệt TT
                                          </button>
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
               </>
           ) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-400">
                   <Wallet className="w-16 h-16 mb-4 text-gray-200" />
                   <p>Chọn nhà cung cấp để xem chi tiết công nợ</p>
               </div>
           )}
       </div>

       {/* QR Modal */}
       {showQRModal && payingExpense && (
           <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
               <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden animate-fade-in">
                   <div className="bg-gray-800 p-4 flex justify-between items-center text-white">
                       <h3 className="font-bold flex items-center gap-2"><CreditCard size={18}/> Thanh toán qua VietQR</h3>
                       <button onClick={() => setShowQRModal(false)} className="hover:bg-gray-700 p-1 rounded"><X/></button>
                   </div>
                   
                   <div className="p-6 flex flex-col items-center">
                       <div className="bg-white p-2 border rounded shadow-inner mb-4">
                           <img src={getQRUrl()} alt="VietQR" className="w-64 h-64 object-contain" />
                       </div>
                       <p className="font-bold text-xl text-red-600 mb-1">{payingExpense.totalAmount.toLocaleString()} VND</p>
                       <p className="text-sm text-gray-500 mb-6">Nội dung: TT {payingExpense.itemName}</p>

                       <div className="w-full border-t pt-4">
                           <label className="block text-sm font-bold text-gray-700 mb-2">Tải lên ảnh hóa đơn / Giao dịch thành công</label>
                           <div className="flex gap-4 items-center">
                               <label className="flex-1 cursor-pointer bg-gray-100 hover:bg-gray-200 border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center transition">
                                   {proofImage ? (
                                       <img src={proofImage} alt="Proof" className="h-32 object-contain" />
                                   ) : (
                                       <>
                                           <Upload className="text-gray-400 mb-2"/>
                                           <span className="text-xs text-gray-500">Ấn để chọn ảnh</span>
                                       </>
                                   )}
                                   <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                               </label>
                           </div>
                       </div>

                       <button 
                         onClick={handleConfirmPayment}
                         disabled={!proofImage}
                         className="w-full mt-6 bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-bold shadow hover:bg-green-700 flex justify-center items-center gap-2"
                       >
                           <CheckCircle size={18} /> Xác nhận Đã thanh toán
                       </button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default DebtManager;