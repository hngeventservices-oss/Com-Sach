import React, { useState, useEffect } from 'react';
import { Dish, DailyMenu, DISH_CATEGORIES, DishCategory, Employee } from '../types';
import * as storage from '../services/storageService';
import { Utensils, Calendar, Plus, Trash2, Edit2, Save, X, ChefHat, Send, CheckCircle } from 'lucide-react';

interface Props {
  currentUser?: Employee;
}

const MenuManager: React.FC<Props> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'daily' | 'dishes'>('daily');
  const [dishes, setDishes] = useState<Dish[]>([]);
  
  // Daily Menu State
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentMenu, setCurrentMenu] = useState<DailyMenu>({ date: '', dishIds: [], published: false });

  // Dish Management State
  const [isEditingDish, setIsEditingDish] = useState<string | null>(null);
  const [dishForm, setDishForm] = useState<Partial<Dish>>({ name: '', category: 'Món chính' });
  const [showDishModal, setShowDishModal] = useState(false);

  // Staff View State
  const [weekDates, setWeekDates] = useState<string[]>([]);

  useEffect(() => {
    refreshData();
    calculateCurrentWeek();
  }, []);

  useEffect(() => {
    // When date changes, load that menu
    const menu = storage.getMenuByDate(selectedDate);
    setCurrentMenu(menu || { date: selectedDate, dishIds: [], published: false });
  }, [selectedDate, dishes]);

  const refreshData = () => {
    setDishes(storage.getDishes());
  };

  const calculateCurrentWeek = () => {
      const curr = new Date();
      // Adjust to get Monday (1) to Sunday (7)
      // If Sunday (0), we need to go back 6 days to get previous Monday
      const day = curr.getDay(); 
      const diff = curr.getDate() - day + (day === 0 ? -6 : 1); 
      
      const monday = new Date(curr.setDate(diff));
      const week: string[] = [];
      
      for (let i = 0; i < 7; i++) {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          week.push(d.toISOString().split('T')[0]);
      }
      setWeekDates(week);
  };

  // --- LOGIC ---
  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishForm.name) return;

    if (isEditingDish) {
      storage.updateDish({ ...dishForm, id: isEditingDish } as Dish);
    } else {
      storage.addDish({ ...dishForm, id: Date.now().toString() } as Dish);
    }
    
    setDishForm({ name: '', category: 'Món chính' });
    setIsEditingDish(null);
    setShowDishModal(false);
    refreshData();
  };

  const handleEditClick = (dish: Dish) => {
    setDishForm(dish);
    setIsEditingDish(dish.id);
    setShowDishModal(true);
  };

  const handleDeleteDish = (id: string) => {
    if (confirm("Bạn có chắc muốn xóa món này?")) {
      storage.deleteDish(id);
      refreshData();
    }
  };

  const toggleDishInMenu = (dishId: string) => {
    const currentIds = currentMenu.dishIds || [];
    let newIds;
    if (currentIds.includes(dishId)) {
      newIds = currentIds.filter(id => id !== dishId);
    } else {
      newIds = [...currentIds, dishId];
    }
    // Auto-save as Draft (published: false) whenever editing, unless it was already published, then keep it
    const updatedMenu = { ...currentMenu, date: selectedDate, dishIds: newIds };
    setCurrentMenu(updatedMenu);
    storage.saveDailyMenu(updatedMenu); 
  };

  const handlePublishMenu = () => {
      const updatedMenu = { ...currentMenu, published: true };
      setCurrentMenu(updatedMenu);
      storage.saveDailyMenu(updatedMenu);
      alert(`Đã xuất bản thực đơn ngày ${formatDate(selectedDate)} cho toàn bộ nhân viên!`);
  };

  // --- HELPERS ---
  const getDayName = (dateStr: string) => {
    const date = new Date(dateStr);
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    return days[date.getDay()];
  };

  const formatDate = (dateStr: string) => {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
  };

  // --- RENDERERS ---

  const renderDishManagement = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-bold text-lg text-gray-700">Danh sách Món ăn trong Kho dữ liệu</h3>
        <button onClick={() => { setDishForm({name: '', category: 'Món chính'}); setIsEditingDish(null); setShowDishModal(true); }} className="bg-orange-500 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-orange-600">
           <Plus size={18} /> Thêm Món Mới
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {DISH_CATEGORIES.map(cat => (
           <div key={cat} className="bg-white border rounded-lg shadow-sm overflow-hidden">
              <div className="bg-orange-50 px-4 py-2 border-b font-bold text-orange-800 flex justify-between items-center">
                {cat}
                <span className="text-xs bg-white px-2 py-1 rounded text-orange-600 border border-orange-200">
                  {dishes.filter(d => d.category === cat).length} món
                </span>
              </div>
              <ul className="divide-y max-h-64 overflow-y-auto">
                {dishes.filter(d => d.category === cat).map(dish => (
                  <li key={dish.id} className="p-3 flex justify-between items-center hover:bg-gray-50 group">
                    <span className="font-medium text-gray-700">{dish.name}</span>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditClick(dish)} className="text-blue-500 hover:bg-blue-100 p-1 rounded"><Edit2 size={14}/></button>
                      <button onClick={() => handleDeleteDish(dish.id)} className="text-red-500 hover:bg-red-100 p-1 rounded"><Trash2 size={14}/></button>
                    </div>
                  </li>
                ))}
                {dishes.filter(d => d.category === cat).length === 0 && (
                  <li className="p-4 text-center text-sm text-gray-400 italic">Chưa có món nào</li>
                )}
              </ul>
           </div>
         ))}
      </div>
    </div>
  );

  const NoteCard = ({ dateStr, menuData, isSmall = false }: { dateStr: string, menuData?: DailyMenu, isSmall?: boolean }) => {
     return (
        <div className={`bg-yellow-100 p-4 rounded-sm shadow-[2px_2px_5px_rgba(0,0,0,0.1)] border-t-[6px] border-yellow-200/50 flex flex-col relative h-full ${isSmall ? 'text-sm' : ''}`}>
            {/* Pin Effect */}
            <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 rounded-full bg-red-500 shadow-sm border border-red-600 z-10"></div>
            
            <div className="text-center border-b border-dashed border-yellow-300 pb-2 mb-2">
                <p className="font-black text-gray-800 tracking-wide uppercase font-hand">{getDayName(dateStr)}</p>
                <p className="text-xs font-bold text-gray-500 font-hand">{formatDate(dateStr)}</p>
            </div>

            <div className="flex-1 space-y-2 font-hand">
                {(!menuData || !menuData.dishIds || menuData.dishIds.length === 0) ? (
                    <div className="text-center text-gray-400 italic mt-4">Chưa có thực đơn</div>
                ) : (
                    DISH_CATEGORIES.map(cat => {
                        const selectedInCat = dishes.filter(d => d.category === cat && menuData.dishIds?.includes(d.id));
                        if (selectedInCat.length === 0) return null;
                        return (
                            <div key={cat}>
                                <h4 className="font-bold text-gray-800 text-xs uppercase underline decoration-yellow-400 decoration-2">{cat}</h4>
                                <ul className="list-none text-gray-900 leading-snug pl-1">
                                    {selectedInCat.map(d => (
                                        <li key={d.id}>- {d.name}</li>
                                    ))}
                                </ul>
                            </div>
                        )
                    })
                )}
            </div>
        </div>
     );
  };

  const renderAdminPlanning = () => (
    <div className="flex flex-col h-full">
       <div className="bg-white p-4 rounded-lg shadow-sm border mb-6 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-4">
             <div className="bg-orange-100 p-2 rounded text-orange-600"><Calendar /></div>
             <div>
                <label className="block text-xs text-gray-500 font-semibold uppercase">Chọn ngày lên thực đơn</label>
                <div className="flex items-center gap-2">
                   <input 
                      type="date" 
                      className="font-bold text-lg text-gray-800 border-none bg-transparent focus:ring-0 cursor-pointer"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                   />
                   <span className="bg-gray-100 px-2 py-1 rounded text-sm font-medium text-gray-600">
                      {getDayName(selectedDate)}
                   </span>
                </div>
             </div>
          </div>
          <div>
              {currentMenu.published ? (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
                      <CheckCircle size={20} />
                      <span className="font-bold">Đã Xuất Bản</span>
                  </div>
              ) : (
                  <button 
                    onClick={handlePublishMenu}
                    disabled={currentMenu.dishIds?.length === 0}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 shadow disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                      <Send size={18} /> Xuất bản cho Nhân viên
                  </button>
              )}
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* SELECTION AREA */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
             {DISH_CATEGORIES.map(cat => {
                 const catDishes = dishes.filter(d => d.category === cat);
                 return (
                   <div key={cat} className="bg-white rounded-lg shadow-sm border flex flex-col">
                      <div className="p-3 bg-gray-50 border-b font-bold text-gray-700">{cat}</div>
                      <div className="p-2 space-y-2">
                         {catDishes.map(dish => {
                            const isSelected = currentMenu.dishIds?.includes(dish.id);
                            return (
                               <div 
                                  key={dish.id} 
                                  onClick={() => toggleDishInMenu(dish.id)}
                                  className={`p-2 rounded cursor-pointer border transition-all flex items-center gap-2 text-sm ${isSelected ? 'bg-green-50 border-green-500 text-green-800 shadow-sm' : 'bg-white border-gray-100 hover:border-gray-300 text-gray-600'}`}
                               >
                                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'bg-green-500 border-green-500' : 'bg-white border-gray-300'}`}>
                                     {isSelected && <Utensils size={10} className="text-white"/>}
                                  </div>
                                  <span className="font-medium">{dish.name}</span>
                               </div>
                            )
                         })}
                         {catDishes.length === 0 && <div className="text-xs text-center text-gray-400 py-4">Trống</div>}
                      </div>
                   </div>
                 )
             })}
          </div>

          {/* GENERATED NOTE PREVIEW */}
          <div className="lg:col-span-1 sticky top-24">
             <div className="transform rotate-1 transition hover:rotate-0 duration-300">
                <NoteCard dateStr={selectedDate} menuData={currentMenu} />
             </div>
             <p className="text-center text-xs text-gray-400 mt-4">Xem trước hiển thị trên thiết bị nhân viên</p>
          </div>
       </div>
    </div>
  );

  const renderStaffWeeklyView = () => {
      const allMenus = storage.getDailyMenus();
      const startDate = weekDates[0] ? formatDate(weekDates[0]) : '';
      const endDate = weekDates[6] ? formatDate(weekDates[6]) : '';

      return (
          <div>
              <div className="bg-white p-6 rounded-lg shadow-sm border mb-6 text-center">
                  <h3 className="text-xl font-bold text-orange-600 uppercase mb-1">Thực Đơn Tuần</h3>
                  <p className="text-gray-500 font-medium">Từ ngày {startDate} đến ngày {endDate}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {weekDates.map(dateStr => {
                      const menu = allMenus.find(m => m.date === dateStr);
                      // Only show content if published
                      const displayMenu = (menu && menu.published) ? menu : undefined;
                      
                      return (
                          <div key={dateStr} className="min-h-[300px]">
                              <NoteCard dateStr={dateStr} menuData={displayMenu} isSmall />
                          </div>
                      );
                  })}
              </div>
          </div>
      );
  };

  // Determine Main Render
  if (currentUser?.role !== 'admin') {
      return (
          <div className="p-6 bg-gray-100 min-h-screen">
             {renderStaffWeeklyView()}
          </div>
      );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-sm min-h-[85vh]">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <ChefHat className="w-8 h-8 text-orange-500" /> Quản lý Thực Đơn
        </h2>
        <div className="flex bg-gray-100 p-1 rounded-lg mt-4 md:mt-0">
          <button 
             onClick={() => setActiveTab('daily')} 
             className={`px-6 py-2 rounded font-medium transition-all ${activeTab === 'daily' ? 'bg-white text-orange-600 shadow' : 'text-gray-500 hover:text-gray-700'}`}
          >
             Lên Thực Đơn
          </button>
          <button 
             onClick={() => setActiveTab('dishes')} 
             className={`px-6 py-2 rounded font-medium transition-all ${activeTab === 'dishes' ? 'bg-white text-orange-600 shadow' : 'text-gray-500 hover:text-gray-700'}`}
          >
             Cấu hình Món
          </button>
        </div>
      </div>

      {activeTab === 'dishes' ? renderDishManagement() : renderAdminPlanning()}

      {/* Modal for Add/Edit Dish */}
      {showDishModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-96 shadow-xl">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-lg text-gray-800">{isEditingDish ? 'Sửa món ăn' : 'Thêm món mới'}</h3>
                  <button onClick={() => setShowDishModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
               </div>
               <form onSubmit={handleSaveDish} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Tên món ăn</label>
                     <input 
                        type="text" 
                        required 
                        className="w-full p-2 border rounded focus:ring-2 focus:ring-orange-500 outline-none" 
                        placeholder="VD: Thịt kho tàu"
                        value={dishForm.name}
                        onChange={e => setDishForm({...dishForm, name: e.target.value})}
                     />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Nhóm món</label>
                     <select 
                        className="w-full p-2 border rounded focus:ring-2 focus:ring-orange-500 outline-none"
                        value={dishForm.category}
                        onChange={e => setDishForm({...dishForm, category: e.target.value as DishCategory})}
                     >
                        {DISH_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                     </select>
                  </div>
                  <button className="w-full bg-orange-500 text-white py-2 rounded font-bold hover:bg-orange-600 mt-2 flex justify-center items-center gap-2">
                     <Save size={18}/> Lưu Món
                  </button>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};

export default MenuManager;