import React, { useState, useEffect } from 'react';
import { SalesRecord } from '../types';
import * as storage from '../services/storageService';
import { analyzeSalesImage } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Camera, Upload, CheckCircle, Loader2 } from 'lucide-react';

const SalesManager: React.FC = () => {
  const [sales, setSales] = useState<SalesRecord[]>([]);
  
  // Manual Entry
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [cash, setCash] = useState(0);
  const [transfer, setTransfer] = useState(0);
  
  // AI
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  useEffect(() => {
    setSales(storage.getSales());
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveRecord(cash, transfer);
  };

  const saveRecord = (c: number, t: number) => {
    const record: SalesRecord = {
      id: Date.now().toString(),
      date,
      cash: c,
      transfer: t,
      totalRevenue: c + t
    };
    storage.addSalesRecord(record);
    setSales(storage.getSales());
    setCash(0);
    setTransfer(0);
    setAiMessage('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setAiMessage('Đang tải và phân tích ảnh...');

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        // Strip prefix "data:image/jpeg;base64,"
        const base64Data = base64String.split(',')[1];
        
        setAiMessage('Gemini đang đọc dữ liệu từ hóa đơn/báo cáo...');
        const result = await analyzeSalesImage(base64Data);
        
        if (result) {
          setCash(result.cash);
          setTransfer(result.transfer);
          setAiMessage('Đã trích xuất dữ liệu thành công! Vui lòng kiểm tra và lưu.');
        } else {
          setAiMessage('Không thể đọc dữ liệu. Vui lòng thử lại hoặc nhập tay.');
        }
        setIsAnalyzing(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setAiMessage('Lỗi xử lý ảnh.');
      setIsAnalyzing(false);
    }
  };

  const totalRevenue = sales.reduce((sum, s) => sum + s.totalRevenue, 0);

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
        <TrendingUpIcon className="w-6 h-6 text-teal-600" /> Quản lý Kinh Doanh
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Entry Form + AI */}
        <div className="bg-teal-50 p-6 rounded-lg h-fit">
          <h3 className="font-semibold text-teal-800 mb-4">Cập nhật doanh thu ngày</h3>
          
          <div className="mb-6 p-4 bg-white rounded border border-teal-100 shadow-sm">
             <div className="flex items-center gap-2 mb-2">
                <Camera className="w-5 h-5 text-purple-600" />
                <span className="font-medium text-sm">Nhập liệu tự động bằng AI</span>
             </div>
             <p className="text-xs text-gray-500 mb-3">Tải lên ảnh báo cáo viết tay hoặc màn hình POS.</p>
             <label className="cursor-pointer bg-purple-100 hover:bg-purple-200 text-purple-700 px-4 py-2 rounded text-sm flex items-center justify-center gap-2 transition">
               <Upload className="w-4 h-4" /> Chọn ảnh
               <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isAnalyzing} />
             </label>
             {isAnalyzing && <div className="mt-2 text-xs text-gray-600 flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin"/> {aiMessage}</div>}
             {!isAnalyzing && aiMessage && <div className="mt-2 text-xs text-green-600 flex items-center gap-1"><CheckCircle className="w-3 h-3"/> {aiMessage}</div>}
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)}
              className="w-full p-2 border rounded"
            />
            <div>
              <label className="text-xs text-gray-500">Tiền mặt</label>
              <input 
                type="number" 
                value={cash} 
                onChange={e => setCash(Number(e.target.value))}
                className="w-full p-2 border rounded font-semibold text-gray-700"
                placeholder="0"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Chuyển khoản</label>
              <input 
                type="number" 
                value={transfer} 
                onChange={e => setTransfer(Number(e.target.value))}
                className="w-full p-2 border rounded font-semibold text-gray-700"
                placeholder="0"
              />
            </div>
            <div className="pt-2 border-t mt-2">
              <div className="flex justify-between text-sm font-bold text-teal-900 mb-3">
                <span>Tổng:</span>
                <span>{(cash + transfer).toLocaleString()} đ</span>
              </div>
              <button type="submit" className="w-full bg-teal-600 text-white py-2 rounded hover:bg-teal-700">Lưu Doanh Thu</button>
            </div>
          </form>
        </div>

        {/* Charts & Stats */}
        <div className="lg:col-span-2 space-y-6">
           <div className="grid grid-cols-3 gap-4">
              <div className="bg-white border rounded p-4 text-center">
                 <p className="text-sm text-gray-500">Tổng doanh thu (Tháng)</p>
                 <p className="text-xl font-bold text-teal-600">{totalRevenue.toLocaleString()} đ</p>
              </div>
              <div className="bg-white border rounded p-4 text-center">
                 <p className="text-sm text-gray-500">Tiền mặt</p>
                 <p className="text-xl font-bold text-green-600">{sales.reduce((sum, s) => sum + s.cash, 0).toLocaleString()} đ</p>
              </div>
              <div className="bg-white border rounded p-4 text-center">
                 <p className="text-sm text-gray-500">Chuyển khoản</p>
                 <p className="text-xl font-bold text-blue-600">{sales.reduce((sum, s) => sum + s.transfer, 0).toLocaleString()} đ</p>
              </div>
           </div>

           <div className="bg-white p-4 rounded-lg border h-80">
              <h3 className="font-semibold mb-4 text-gray-700">Biểu đồ doanh thu 7 ngày gần nhất</h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sales.slice().reverse().slice(0, 7).reverse()}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(val) => new Date(val).getDate().toString()} />
                  <YAxis />
                  <Tooltip formatter={(value) => value.toLocaleString()} />
                  <Legend />
                  <Bar dataKey="cash" name="Tiền mặt" fill="#82ca9d" stackId="a" />
                  <Bar dataKey="transfer" name="CK" fill="#8884d8" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
           </div>
        </div>

      </div>
    </div>
  );
};

// Helper icon since I can't import everything in one line sometimes or prefer local definition
function TrendingUpIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
  )
}

export default SalesManager;