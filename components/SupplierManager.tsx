import React, { useState, useEffect } from 'react';
import { Supplier, Employee, Expense, BANKS } from '../types';
import * as storage from '../services/storageService';
import { Truck, Star, Phone, MapPin, Building2, User, Plus, Edit2, Trash2, Search, Filter, AlertTriangle, TrendingUp, X, Save, CreditCard } from 'lucide-react';

interface Props {
    currentUser: Employee;
}

const SupplierManager: React.FC<Props> = ({ currentUser }) => {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [isEditing, setIsEditing] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    
    // Filter & Sort
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState<'rating' | 'price' | 'name'>('rating');

    // Form State
    const [formData, setFormData] = useState<Partial<Supplier>>({
        type: 'individual', ratingService: 5, ratingPrice: 5
    });

    useEffect(() => {
        refreshData();
    }, []);

    const refreshData = () => {
        setSuppliers(storage.getSuppliers());
        setExpenses(storage.getExpenses());
    };

    const hasWriteAccess = currentUser.role === 'admin';

    // --- LOGIC: PRICE ALERT SYSTEM ---
    // Returns items that are constantly increasing in price for this supplier
    const checkPriceHealth = (supplierId: string) => {
        const supplierExpenses = expenses.filter(e => e.supplierId === supplierId);
        // Group by Item Name + Unit
        const itemHistory: { [key: string]: Expense[] } = {};
        
        supplierExpenses.forEach(e => {
            const key = `${e.itemName}-${e.unit}`;
            if (!itemHistory[key]) itemHistory[key] = [];
            itemHistory[key].push(e);
        });

        const warningItems: string[] = [];

        Object.keys(itemHistory).forEach(key => {
            // Sort by date ASC
            const history = itemHistory[key].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            
            // Check last 3 entries
            if (history.length >= 3) {
                const last3 = history.slice(-3);
                // Check if price is strictly increasing: P1 < P2 < P3
                if (last3[0].unitPrice < last3[1].unitPrice && last3[1].unitPrice < last3[2].unitPrice) {
                    const increase = ((last3[2].unitPrice - last3[0].unitPrice) / last3[0].unitPrice * 100).toFixed(0);
                    warningItems.push(`${key.split('-')[0]} (+${increase}%)`);
                }
            }
        });

        return warningItems;
    };

    // --- FORM HANDLERS ---
    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!hasWriteAccess) return;

        // Find bank name from selected BIN
        const selectedBank = BANKS.find(b => b.bin === formData.bankBin);
        const newSupplier = { ...formData, bankName: selectedBank?.name } as Supplier;
        
        if (isEditing) {
            storage.updateSupplier({ ...newSupplier, id: isEditing });
        } else {
            storage.addSupplier({ ...newSupplier, id: Date.now().toString() });
        }
        
        setShowForm(false);
        setIsEditing(null);
        setFormData({ type: 'individual', ratingService: 5, ratingPrice: 5 });
        refreshData();
    };

    const handleEdit = (s: Supplier) => {
        setFormData(s);
        setIsEditing(s.id);
        setShowForm(true);
    };

    const handleDelete = (id: string) => {
        if (confirm("Xóa nhà cung cấp này?")) {
            storage.deleteSupplier(id);
            refreshData();
        }
    };

    // --- RENDER HELPERS ---
    const renderStars = (count: number) => {
        return (
            <div className="flex">
                {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className={i < count ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
                ))}
            </div>
        );
    };

    const getName = (s: Supplier) => s.type === 'individual' ? s.name : s.companyName;

    // Filter Logic
    const filteredSuppliers = suppliers.filter(s => {
        const name = getName(s)?.toLowerCase() || '';
        return name.includes(searchTerm.toLowerCase());
    }).sort((a, b) => {
        if (sortBy === 'rating') {
            // Average of Service + Price
            const scoreA = (a.ratingService + a.ratingPrice) / 2;
            const scoreB = (b.ratingService + b.ratingPrice) / 2;
            return scoreB - scoreA;
        }
        if (sortBy === 'price') return b.ratingPrice - a.ratingPrice; // Higher price rating = Better price (usually means cheaper/better value)
        if (sortBy === 'name') return (getName(a) || '').localeCompare(getName(b) || '');
        return 0;
    });

    return (
        <div className="p-6 bg-white rounded-lg shadow-sm min-h-screen">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <Truck className="w-8 h-8 text-indigo-600" /> Quản lý Nhà Cung Cấp
                </h2>
                {hasWriteAccess && !showForm && (
                    <button onClick={() => { setIsEditing(null); setFormData({ type: 'individual', ratingService: 5, ratingPrice: 5 }); setShowForm(true); }} 
                        className="bg-indigo-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-indigo-700 shadow">
                        <Plus size={18} /> Thêm Nhà cung cấp
                    </button>
                )}
            </div>

            {/* Form */}
            {showForm && (
                <div className="bg-gray-50 p-6 rounded-lg border border-indigo-100 mb-8 animate-in slide-in-from-top-4">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-indigo-800 text-lg">{isEditing ? 'Sửa thông tin' : 'Thêm mới NCC'}</h3>
                        <button onClick={() => setShowForm(false)}><X className="text-gray-400 hover:text-red-500" /></button>
                    </div>
                    <form onSubmit={handleSave} className="space-y-6">
                        {/* Section 1: Basic Info */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-gray-700 border-b pb-1">Thông tin cơ bản</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Loại hình</label>
                                    <select 
                                        className="w-full p-2 border rounded"
                                        value={formData.type}
                                        onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                                    >
                                        <option value="individual">Cá nhân</option>
                                        <option value="business">Doanh nghiệp</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Địa chỉ</label>
                                    <input required type="text" className="w-full p-2 border rounded" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} />
                                </div>
                            </div>

                            {formData.type === 'individual' ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white rounded border">
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Tên Nhà cung cấp</label>
                                        <input required type="text" className="w-full p-2 border rounded" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Số điện thoại</label>
                                        <input required type="text" className="w-full p-2 border rounded" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Số CCCD</label>
                                        <input type="text" className="w-full p-2 border rounded" value={formData.idCard || ''} onChange={e => setFormData({...formData, idCard: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Ngày cấp</label>
                                        <input type="date" className="w-full p-2 border rounded" value={formData.idCardDate || ''} onChange={e => setFormData({...formData, idCardDate: e.target.value})} />
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white rounded border">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium mb-1">Tên Công ty</label>
                                        <input required type="text" className="w-full p-2 border rounded" value={formData.companyName || ''} onChange={e => setFormData({...formData, companyName: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Mã số thuế</label>
                                        <input required type="text" className="w-full p-2 border rounded" value={formData.taxId || ''} onChange={e => setFormData({...formData, taxId: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">SĐT Công ty</label>
                                        <input type="text" className="w-full p-2 border rounded" value={formData.companyPhone || ''} onChange={e => setFormData({...formData, companyPhone: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Người phụ trách</label>
                                        <input type="text" className="w-full p-2 border rounded" value={formData.contactPerson || ''} onChange={e => setFormData({...formData, contactPerson: e.target.value})} />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1">SĐT Người phụ trách</label>
                                        <input type="text" className="w-full p-2 border rounded" value={formData.contactPhone || ''} onChange={e => setFormData({...formData, contactPhone: e.target.value})} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Section 2: Banking Info */}
                        <div className="space-y-4">
                            <h4 className="font-semibold text-gray-700 border-b pb-1 flex items-center gap-2"><CreditCard size={18}/> Thông tin Thanh toán</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-purple-50 p-4 rounded border border-purple-100">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Ngân hàng</label>
                                    <select 
                                        className="w-full p-2 border rounded"
                                        value={formData.bankBin || ''}
                                        onChange={e => setFormData({...formData, bankBin: e.target.value})}
                                    >
                                        <option value="">-- Chọn Ngân hàng --</option>
                                        {BANKS.map(b => (
                                            <option key={b.bin} value={b.bin}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Số tài khoản</label>
                                    <input 
                                        type="text" 
                                        className="w-full p-2 border rounded" 
                                        placeholder="Số TK"
                                        value={formData.bankNumber || ''} 
                                        onChange={e => setFormData({...formData, bankNumber: e.target.value})} 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Chủ tài khoản</label>
                                    <input 
                                        type="text" 
                                        className="w-full p-2 border rounded uppercase" 
                                        placeholder="TÊN CHỦ TK"
                                        value={formData.bankOwner || ''} 
                                        onChange={e => setFormData({...formData, bankOwner: e.target.value.toUpperCase()})} 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Section 3: Ratings */}
                        <div className="bg-yellow-50 p-4 rounded border border-yellow-200">
                             <h4 className="font-bold text-yellow-800 text-sm mb-2 flex items-center gap-2"><Star size={16}/> Đánh giá chất lượng</h4>
                             <div className="grid grid-cols-2 gap-4">
                                 <div>
                                     <label className="block text-xs font-semibold mb-1">Thái độ phục vụ</label>
                                     <input type="range" min="1" max="5" className="w-full" value={formData.ratingService} onChange={e => setFormData({...formData, ratingService: Number(e.target.value)})} />
                                     <div className="text-center font-bold text-yellow-600">{formData.ratingService} sao</div>
                                 </div>
                                 <div>
                                     <label className="block text-xs font-semibold mb-1">Mức độ giá tốt</label>
                                     <input type="range" min="1" max="5" className="w-full" value={formData.ratingPrice} onChange={e => setFormData({...formData, ratingPrice: Number(e.target.value)})} />
                                     <div className="text-center font-bold text-yellow-600">{formData.ratingPrice} sao</div>
                                 </div>
                             </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                             <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 bg-gray-200 rounded">Hủy</button>
                             <button type="submit" className="px-6 py-2 bg-indigo-600 text-white font-bold rounded hover:bg-indigo-700 flex items-center gap-2">
                                <Save size={18}/> Lưu Thông Tin
                             </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6 bg-gray-50 p-3 rounded border">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4"/>
                    <input 
                        type="text" 
                        placeholder="Tìm theo tên NCC..." 
                        className="w-full pl-9 p-2 border rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-gray-500"/>
                    <select className="p-2 border rounded text-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
                        <option value="rating">Xếp theo Đánh giá cao</option>
                        <option value="price">Xếp theo Giá tốt</option>
                        <option value="name">Xếp theo Tên A-Z</option>
                    </select>
                </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSuppliers.map(s => {
                    const priceAlerts = checkPriceHealth(s.id);
                    const hasAlert = priceAlerts.length > 0;
                    const bankInfo = BANKS.find(b => b.bin === s.bankBin);

                    return (
                        <div key={s.id} className={`bg-white rounded-xl shadow-sm border overflow-hidden hover:shadow-md transition relative group ${hasAlert ? 'border-red-300 ring-1 ring-red-100' : 'border-gray-200'}`}>
                            {hasAlert && (
                                <div className="bg-red-50 text-red-600 text-xs font-bold px-3 py-1 flex items-center gap-1 border-b border-red-100">
                                    <TrendingUp size={12}/> Cảnh báo: Tăng giá liên tục ({priceAlerts.length})
                                </div>
                            )}
                            <div className="p-5">
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-full ${s.type === 'individual' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                                            {s.type === 'individual' ? <User size={20}/> : <Building2 size={20}/>}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-800 line-clamp-1">{getName(s)}</h3>
                                            <p className="text-xs text-gray-500">{s.type === 'individual' ? 'Cá nhân' : 'Doanh nghiệp'}</p>
                                        </div>
                                    </div>
                                    {hasWriteAccess && (
                                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                            <button onClick={() => handleEdit(s)} className="p-1.5 hover:bg-gray-100 rounded text-blue-600"><Edit2 size={16}/></button>
                                            <button onClick={() => handleDelete(s.id)} className="p-1.5 hover:bg-gray-100 rounded text-red-600"><Trash2 size={16}/></button>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2 text-sm text-gray-600 mb-4">
                                    <div className="flex items-start gap-2">
                                        <MapPin size={14} className="mt-1 shrink-0 text-gray-400"/>
                                        <span className="line-clamp-2">{s.address}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Phone size={14} className="shrink-0 text-gray-400"/>
                                        <span>{s.phone || s.companyPhone}</span>
                                    </div>
                                    {s.type === 'business' && (
                                        <div className="flex items-center gap-2 pl-6 text-xs text-gray-500">
                                           <span>LH: {s.contactPerson} ({s.contactPhone})</span>
                                        </div>
                                    )}
                                </div>

                                {/* Bank Info Display */}
                                {s.bankNumber && (
                                    <div className="bg-purple-50 p-2 rounded text-xs text-purple-800 mb-3 border border-purple-100">
                                        <div className="font-bold flex items-center gap-1"><CreditCard size={12}/> {bankInfo?.name || 'Ngân hàng'}</div>
                                        <div>STK: {s.bankNumber}</div>
                                        <div className="uppercase text-[10px]">{s.bankOwner}</div>
                                    </div>
                                )}

                                {/* Ratings */}
                                <div className="bg-gray-50 p-3 rounded-lg flex justify-between text-xs">
                                    <div>
                                        <div className="text-gray-400 mb-1">Phục vụ</div>
                                        {renderStars(s.ratingService)}
                                    </div>
                                    <div className="text-right">
                                        <div className="text-gray-400 mb-1">Giá cả</div>
                                        {renderStars(s.ratingPrice)}
                                    </div>
                                </div>

                                {hasAlert && (
                                    <div className="mt-3 text-xs text-red-500 bg-red-50 p-2 rounded">
                                        <strong>Mặt hàng tăng giá:</strong> {priceAlerts.join(', ')}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
                {filteredSuppliers.length === 0 && (
                    <div className="col-span-full py-10 text-center text-gray-400">Không tìm thấy nhà cung cấp nào</div>
                )}
            </div>
        </div>
    );
};

export default SupplierManager;