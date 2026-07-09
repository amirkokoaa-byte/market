import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Percent, Plus, Tag, Trash2, Edit2, Calendar } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Offer, OfferType, TargetType } from '../types';

export const Offers = () => {
  const { offers, addOffer, updateOffer, deleteOffer, products, categories } = useDatabase();
  const [showModal, setShowModal] = useState(false);
  
  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<OfferType>('percentage');
  const [targetType, setTargetType] = useState<TargetType>('all');
  const [targetId, setTargetId] = useState('');
  const [value, setValue] = useState('');
  const [buyQuantity, setBuyQuantity] = useState('');
  const [getQuantity, setGetQuantity] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [active, setActive] = useState(true);

  const openModal = (offer?: Offer) => {
    if (offer) {
      setEditingId(offer.id);
      setName(offer.name);
      setType(offer.type);
      setTargetType(offer.targetType);
      setTargetId(offer.targetId || '');
      setValue(offer.value?.toString() || '');
      setBuyQuantity(offer.buyQuantity?.toString() || '');
      setGetQuantity(offer.getQuantity?.toString() || '');
      setStartDate(offer.startDate.split('T')[0]);
      setEndDate(offer.endDate.split('T')[0]);
      setActive(offer.active);
    } else {
      setEditingId(null);
      setName('');
      setType('percentage');
      setTargetType('all');
      setTargetId('');
      setValue('');
      setBuyQuantity('');
      setGetQuantity('');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
      setActive(true);
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const offerData: Offer = {
      id: editingId || uuidv4(),
      name,
      type,
      targetType,
      targetId: targetType !== 'all' ? targetId : undefined,
      value: type !== 'buy_x_get_y' ? Number(value) : undefined,
      buyQuantity: type === 'buy_x_get_y' ? Number(buyQuantity) : undefined,
      getQuantity: type === 'buy_x_get_y' ? Number(getQuantity) : undefined,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      active
    };

    if (editingId) {
      updateOffer(editingId, offerData);
    } else {
      addOffer(offerData);
    }
    closeModal();
  };

  const getTargetName = (offer: Offer) => {
    if (offer.targetType === 'all') return 'جميع المنتجات';
    if (offer.targetType === 'category') {
      const category = categories.find(c => c.id === offer.targetId);
      return `قسم: ${category ? category.name : 'غير معروف'}`;
    }
    if (offer.targetType === 'product') {
      const product = products.find(p => p.id === offer.targetId);
      return `منتج: ${product ? product.name : 'غير معروف'}`;
    }
    return '';
  };

  const getOfferDescription = (offer: Offer) => {
    if (offer.type === 'percentage') return `خصم ${offer.value}%`;
    if (offer.type === 'fixed') return `خصم ${offer.value} ج.م`;
    if (offer.type === 'buy_x_get_y') return `اشتر ${offer.buyQuantity} واحصل على ${offer.getQuantity} مجاناً`;
    return '';
  };

  const isOfferValid = (offer: Offer) => {
    const now = new Date().getTime();
    const start = new Date(offer.startDate).getTime();
    const end = new Date(offer.endDate).getTime();
    return offer.active && now >= start && now <= end;
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إدارة العروض والتخفيضات</h2>
          <p className="text-slate-500 mt-1">إنشاء ومتابعة العروض التسويقية على المنتجات والأقسام</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-primary-700 transition-colors flex items-center gap-2 shadow-sm shadow-primary-600/20"
        >
          <Plus className="w-5 h-5" />
          إضافة عرض جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {offers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 border-dashed">
            <Percent className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            لا توجد عروض مسجلة
          </div>
        ) : (
          offers.map(offer => (
            <div key={offer.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col transition-all hover:shadow-md relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-2 h-full ${isOfferValid(offer) ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
              
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-primary-50 text-primary-600 rounded-full flex items-center justify-center">
                  <Percent className="w-6 h-6" />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => openModal(offer)}
                    className="text-slate-400 hover:text-primary-600 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => { if(window.confirm('تأكيد الحذف؟')) deleteOffer(offer.id); }}
                    className="text-slate-400 hover:text-red-600 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <h3 className="font-bold text-lg text-slate-900 mb-2">{offer.name}</h3>
              
              <div className="space-y-3 mb-6 flex-1">
                <div className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 p-2 rounded-lg font-medium">
                  <Tag className="w-4 h-4 text-slate-400" />
                  <span>{getOfferDescription(offer)}</span>
                </div>
                
                <div className="text-sm text-slate-600">
                  <span className="font-bold text-slate-900">يطبق على: </span>
                  {getTargetName(offer)}
                </div>

                <div className="text-sm text-slate-600 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span dir="ltr">{new Date(offer.startDate).toLocaleDateString()} - {new Date(offer.endDate).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${isOfferValid(offer) ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {isOfferValid(offer) ? 'نشط وساري' : 'منتهي أو غير مفعل'}
                </span>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs font-medium text-slate-600">مفعل</span>
                  <input 
                    type="checkbox"
                    checked={offer.active}
                    onChange={(e) => updateOffer(offer.id, { active: e.target.checked })}
                    className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                  />
                </label>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-slate-900 text-lg mb-6 border-b border-slate-100 pb-4">
              {editingId ? 'تعديل بيانات العرض' : 'إضافة عرض جديد'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم العرض *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  placeholder="مثال: خصم الصيف، عرض الجبن..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">نوع العرض *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as OfferType)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                >
                  <option value="percentage">خصم نسبة مئوية (%)</option>
                  <option value="fixed">خصم مبلغ ثابت (ج.م)</option>
                  <option value="buy_x_get_y">اشترِ (س) واحصل على (ص) مجاناً</option>
                </select>
              </div>

              {type !== 'buy_x_get_y' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {type === 'percentage' ? 'نسبة الخصم (%) *' : 'قيمة الخصم (ج.م) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المشتراة *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={buyQuantity}
                      onChange={(e) => setBuyQuantity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المجانية *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={getQuantity}
                      onChange={(e) => setGetQuantity(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 mt-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">يطبق العرض على *</label>
                <select
                  value={targetType}
                  onChange={(e) => {
                    setTargetType(e.target.value as TargetType);
                    setTargetId('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none mb-3"
                >
                  <option value="all">جميع المنتجات</option>
                  <option value="category">قسم محدد</option>
                  <option value="product">منتج محدد</option>
                </select>

                {targetType === 'category' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">اختر القسم *</label>
                    <select
                      required
                      value={targetId}
                      onChange={(e) => setTargetId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                    >
                      <option value="">-- اختر القسم --</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {targetType === 'product' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">اختر المنتج *</label>
                    <select
                      required
                      value={targetId}
                      onChange={(e) => setTargetId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                    >
                      <option value="">-- اختر المنتج --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.barcode})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ البداية *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تاريخ النهاية *</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={closeModal} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-primary-600 text-white hover:bg-primary-700 rounded-xl font-bold transition-colors">
                  حفظ العرض
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
