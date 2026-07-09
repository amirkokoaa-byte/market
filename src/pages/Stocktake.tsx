import React, { useState, useRef, useEffect } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { ClipboardCheck, Search, Plus, Save, Play, Check, AlertTriangle, Eye, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { StocktakeSession, StocktakeItem, Product } from '../types';

export const Stocktake = () => {
  const { products, stocktakes, currentUser, addStocktake, updateProduct, updateStocktake } = useDatabase();
  const [activeTab, setActiveTab] = useState<'archive' | 'new'>('archive');
  
  // New Stocktake State
  const [currentSession, setCurrentSession] = useState<StocktakeSession | null>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Archive State
  const [viewSession, setViewSession] = useState<StocktakeSession | null>(null);

  useEffect(() => {
    if (activeTab === 'new' && currentSession) {
      barcodeInputRef.current?.focus();
    }
  }, [activeTab, currentSession]);

  const handleStartSession = () => {
    const newSession: StocktakeSession = {
      id: uuidv4(),
      userId: currentUser?.id || '',
      date: new Date().toISOString(),
      status: 'draft',
      items: [],
      totalShortageValue: 0,
      totalSurplusValue: 0,
    };
    setCurrentSession(newSession);
    setActiveTab('new');
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim() || !currentSession) return;
    
    const product = products.find(p => p.barcode === barcodeInput.trim());
    if (product) {
      handleProductScanned(product);
    } else {
      alert('المنتج غير موجود');
    }
    setBarcodeInput('');
  };

  const handleProductScanned = (product: Product) => {
    if (!currentSession) return;
    
    // Check if already in session
    const existingIndex = currentSession.items.findIndex(i => i.productId === product.id);
    let newItems = [...currentSession.items];
    
    if (existingIndex >= 0) {
      const item = newItems[existingIndex];
      const newActual = item.actualQuantity + 1;
      const difference = newActual - item.systemQuantity;
      newItems[existingIndex] = {
        ...item,
        actualQuantity: newActual,
        difference,
        valueDifference: difference * product.purchasePrice
      };
    } else {
      newItems.push({
        productId: product.id,
        systemQuantity: product.stock,
        actualQuantity: 1,
        difference: 1 - product.stock,
        valueDifference: (1 - product.stock) * product.purchasePrice
      });
    }
    
    setCurrentSession({ ...currentSession, items: newItems });
  };

  const updateItemQuantity = (productId: string, quantity: number) => {
    if (!currentSession) return;
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const newItems = currentSession.items.map(item => {
      if (item.productId === productId) {
        const diff = quantity - item.systemQuantity;
        return {
          ...item,
          actualQuantity: quantity,
          difference: diff,
          valueDifference: diff * product.purchasePrice
        };
      }
      return item;
    });
    setCurrentSession({ ...currentSession, items: newItems });
  };

  const handleCompleteSession = () => {
    if (!currentSession) return;
    if (!window.confirm('هل أنت متأكد من إنهاء الجرد وتحديث أرصدة المخزن؟')) return;

    let totalShortage = 0;
    let totalSurplus = 0;

    // Update Product Stock
    currentSession.items.forEach(item => {
      if (item.difference !== 0) {
        updateProduct(item.productId, { stock: item.actualQuantity });
        
        if (item.difference < 0) {
          totalShortage += Math.abs(item.valueDifference);
        } else {
          totalSurplus += item.valueDifference;
        }
      }
    });

    const finalSession: StocktakeSession = {
      ...currentSession,
      status: 'completed',
      totalShortageValue: totalShortage,
      totalSurplusValue: totalSurplus,
    };

    addStocktake(finalSession);
    setCurrentSession(null);
    setActiveTab('archive');
    alert('تم إنهاء وتسوية الجرد بنجاح وتحديث المخازن.');
  };

  const filteredProducts = products.filter(p => p.name.includes(searchQuery) || p.barcode.includes(searchQuery)).slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">الجرد الدوري</h2>
          <p className="text-slate-500 mt-1">إدارة جرد المخزون وتسوية الأرصدة</p>
        </div>
        {activeTab === 'archive' && (
          <button 
            onClick={handleStartSession}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Play className="w-5 h-5" />
            بدء جلسة جرد
          </button>
        )}
      </div>

      {activeTab === 'archive' && !viewSession && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="p-4">رقم الجلسة</th>
                <th className="p-4">التاريخ</th>
                <th className="p-4">عدد الأصناف</th>
                <th className="p-4 text-emerald-600">قيمة الزيادة</th>
                <th className="p-4 text-red-600">قيمة العجز</th>
                <th className="p-4">الحالة</th>
                <th className="p-4">عرض</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stocktakes.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(st => (
                <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-mono text-xs">{st.id.split('-')[0]}</td>
                  <td className="p-4" dir="ltr">{new Date(st.date).toLocaleString('ar-EG')}</td>
                  <td className="p-4 font-bold">{st.items.length}</td>
                  <td className="p-4 font-bold text-emerald-600">{st.totalSurplusValue.toLocaleString()} ج.م</td>
                  <td className="p-4 font-bold text-red-600">{st.totalShortageValue.toLocaleString()} ج.م</td>
                  <td className="p-4">
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs font-bold">مكتمل</span>
                  </td>
                  <td className="p-4">
                    <button onClick={() => setViewSession(st)} className="text-primary-600 hover:text-primary-700 p-2 bg-primary-50 rounded-lg">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {stocktakes.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400">لا توجد جلسات جرد سابقة</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {viewSession && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold">تفاصيل الجرد #{viewSession.id.split('-')[0]}</h3>
              <p className="text-slate-500 text-sm mt-1">{new Date(viewSession.date).toLocaleString('ar-EG')}</p>
            </div>
            <button onClick={() => setViewSession(null)} className="text-slate-500 hover:text-slate-700 p-2 bg-slate-100 rounded-xl"><X className="w-5 h-5"/></button>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
              <span className="text-emerald-700 font-bold block mb-1">أرباح تسوية (زيادة)</span>
              <span className="text-2xl font-black text-emerald-800">{viewSession.totalSurplusValue.toLocaleString()} ج.م</span>
            </div>
            <div className="p-4 bg-red-50 rounded-xl border border-red-100">
              <span className="text-red-700 font-bold block mb-1">خسائر عجز (نقص)</span>
              <span className="text-2xl font-black text-red-800">{viewSession.totalShortageValue.toLocaleString()} ج.م</span>
            </div>
          </div>

          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500 font-medium">
              <tr>
                <th className="p-3">المنتج</th>
                <th className="p-3">الكمية الدفترية</th>
                <th className="p-3">الكمية الفعلية</th>
                <th className="p-3">الفرق</th>
                <th className="p-3">القيمة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {viewSession.items.map(item => {
                const product = products.find(p => p.id === item.productId);
                return (
                  <tr key={item.productId}>
                    <td className="p-3 font-bold">{product?.name}</td>
                    <td className="p-3 text-slate-500">{item.systemQuantity}</td>
                    <td className="p-3">{item.actualQuantity}</td>
                    <td className="p-3 font-bold" dir="ltr">
                      {item.difference > 0 ? <span className="text-emerald-600">+{item.difference}</span> : 
                       item.difference < 0 ? <span className="text-red-600">{item.difference}</span> : 
                       <span className="text-slate-400">0</span>}
                    </td>
                    <td className="p-3 font-bold" dir="ltr">
                      {item.valueDifference > 0 ? <span className="text-emerald-600">+{item.valueDifference} ج.م</span> : 
                       item.valueDifference < 0 ? <span className="text-red-600">{item.valueDifference} ج.م</span> : 
                       <span className="text-slate-400">0 ج.م</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'new' && currentSession && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2">قراءة الباركود</h3>
              <form onSubmit={handleBarcodeSubmit}>
                <input 
                  ref={barcodeInputRef}
                  value={barcodeInput}
                  onChange={e => setBarcodeInput(e.target.value)}
                  placeholder="مرر الباركود هنا..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 outline-none focus:border-primary-500 font-mono text-center"
                  autoFocus
                />
              </form>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2">بحث يدوي</h3>
              <input 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="اسم أو باركود..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 outline-none focus:border-primary-500 mb-2"
              />
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {filteredProducts.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => handleProductScanned(p)}
                    className="w-full text-right p-2 hover:bg-slate-50 rounded-lg border border-slate-100 flex justify-between items-center text-sm"
                  >
                    <span className="font-bold truncate">{p.name}</span>
                    <Plus className="w-4 h-4 text-primary-500" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg text-slate-900">قائمة جرد المنتجات</h3>
              <button 
                onClick={handleCompleteSession}
                className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <Check className="w-5 h-5" />
                تسوية العجز/الزيادة وإنهاء
              </button>
            </div>

            <div className="flex-1 overflow-auto border border-slate-100 rounded-xl">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-slate-500 font-medium sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="p-4">المنتج</th>
                    <th className="p-4">الكمية بالنظام</th>
                    <th className="p-4">الكمية الفعلية</th>
                    <th className="p-4">الفرق</th>
                    <th className="p-4">قيمة الفرق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentSession.items.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    return (
                      <tr key={item.productId} className={`hover:bg-slate-50 ${item.difference !== 0 ? (item.difference > 0 ? 'bg-emerald-50/30' : 'bg-red-50/30') : ''}`}>
                        <td className="p-4 font-bold">{product?.name}</td>
                        <td className="p-4 font-mono text-slate-500">{item.systemQuantity}</td>
                        <td className="p-4">
                          <input 
                            type="number"
                            min="0"
                            value={item.actualQuantity}
                            onChange={(e) => updateItemQuantity(item.productId, Number(e.target.value) || 0)}
                            className="w-24 bg-white border border-slate-200 rounded-lg py-1 px-2 outline-none focus:border-primary-500 text-center font-bold"
                          />
                        </td>
                        <td className="p-4 font-bold" dir="ltr">
                          {item.difference > 0 ? <span className="text-emerald-600">+{item.difference}</span> : 
                           item.difference < 0 ? <span className="text-red-600">{item.difference}</span> : 
                           <span className="text-slate-400">0</span>}
                        </td>
                        <td className="p-4 font-bold" dir="ltr">
                          {item.valueDifference > 0 ? <span className="text-emerald-600">+{item.valueDifference} ج.م</span> : 
                           item.valueDifference < 0 ? <span className="text-red-600">{item.valueDifference} ج.م</span> : 
                           <span className="text-slate-400">0 ج.م</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {currentSession.items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-slate-400">
                        <AlertTriangle className="w-12 h-12 mx-auto text-slate-200 mb-3" />
                        لم يتم جرد أي منتج حتى الآن.<br/>قم بقراءة باركود المنتجات أو البحث عنها يدوياً للبدء.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center px-4">
              <span className="text-slate-500">الأصناف المجرودة: <strong className="text-slate-900">{currentSession.items.length}</strong></span>
              <button onClick={() => {
                if(window.confirm('إلغاء الجلسة؟ لن يتم حفظ أي تعديلات.')) {
                  setCurrentSession(null); setActiveTab('archive');
                }
              }} className="text-red-500 hover:text-red-600 font-medium text-sm">
                إلغاء الجلسة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
