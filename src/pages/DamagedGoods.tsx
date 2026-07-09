import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Trash2, AlertTriangle, PackageX, Calendar, Package } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { DamageRecord, ProductBatch } from '../types';

export const DamagedGoods = () => {
  const { products, addDamageRecord, damageRecords, updateProduct, currentUser } = useDatabase();
  const [showModal, setShowModal] = useState(false);
  
  // Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<'expired' | 'damaged'>('expired');

  const selectedProduct = products.find(p => p.id === selectedProductId);
  const availableBatches = selectedProduct?.batches || [];

  const handleOpenModal = () => {
    setSelectedProductId('');
    setSelectedBatchId('');
    setQuantity('');
    setReason('expired');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const qty = Number(quantity);
    if (qty <= 0) return;

    // Deduct stock
    const newStock = Math.max(0, selectedProduct.stock - qty);
    let updatedBatches = selectedProduct.batches ? [...selectedProduct.batches] : [];
    
    if (selectedBatchId) {
       updatedBatches = updatedBatches.map(b => {
         if (b.id === selectedBatchId) {
           return { ...b, quantity: Math.max(0, b.quantity - qty) };
         }
         return b;
       });
    }

    updateProduct(selectedProduct.id, { 
      stock: newStock,
      batches: updatedBatches
    });

    const record: DamageRecord = {
      id: uuidv4(),
      productId: selectedProduct.id,
      batchId: selectedBatchId || undefined,
      quantity: qty,
      unitCost: selectedProduct.purchasePrice,
      reason,
      date: new Date().toISOString(),
      userId: currentUser?.id || '',
    };

    addDamageRecord(record);
    handleCloseModal();
  };

  const getTotalLoss = () => {
    return damageRecords.reduce((sum, r) => sum + (r.quantity * r.unitCost), 0);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إعدام التوالف ومنتهية الصلاحية</h2>
          <p className="text-slate-500 mt-1">سحب المنتجات التالفة أو منتهية الصلاحية وتسجيل الخسائر</p>
        </div>
        <button 
          onClick={handleOpenModal}
          className="bg-red-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-red-700 transition-colors flex items-center gap-2 shadow-sm shadow-red-600/20"
        >
          <Trash2 className="w-5 h-5" />
          إضافة عملية إعدام
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-500">إجمالي الخسائر المسجلة</h3>
            <p className="text-2xl font-black text-slate-900 mt-1">{getTotalLoss().toLocaleString()} ج.م</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h3 className="font-bold text-slate-900 text-lg">سجل الإعدامات</h3>
        </div>
        
        {damageRecords.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <PackageX className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p>لا توجد سجلات لتوالف أو منتجات منتهية الصلاحية</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-6 py-4 font-medium">المنتج</th>
                  <th className="px-6 py-4 font-medium">السبب</th>
                  <th className="px-6 py-4 font-medium">الكمية</th>
                  <th className="px-6 py-4 font-medium">إجمالي التكلفة المهدرة</th>
                  <th className="px-6 py-4 font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {damageRecords.slice().reverse().map((record) => {
                  const product = products.find(p => p.id === record.productId);
                  return (
                    <tr key={record.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {product?.name || 'منتج محذوف'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-bold
                          ${record.reason === 'expired' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                          {record.reason === 'expired' ? 'منتهي الصلاحية' : 'تالف / مكسور'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-700">{record.quantity}</td>
                      <td className="px-6 py-4 font-black text-red-600">
                        {(record.quantity * record.unitCost).toLocaleString()} ج.م
                      </td>
                      <td className="px-6 py-4 text-slate-500" dir="ltr">
                        {new Date(record.date).toLocaleString('ar-EG')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="font-bold text-slate-900 text-lg mb-6 border-b border-slate-100 pb-4">
              تسجيل منتجات تالفة أو منتهية الصلاحية
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اختر المنتج *</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    setSelectedBatchId('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                >
                  <option value="">-- ابحث عن المنتج --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (المتاح: {p.stock})</option>
                  ))}
                </select>
              </div>

              {selectedProduct?.hasExpiryDate && availableBatches.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">التشغيلة (تاريخ الصلاحية)</label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="">-- اختر التشغيلة (اختياري) --</option>
                    {availableBatches.map(b => (
                      <option key={b.id} value={b.id}>
                         صلاحية: {new Date(b.expiryDate).toLocaleDateString()} (الكمية: {b.quantity})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المهدرة *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={selectedBatchId ? availableBatches.find(b => b.id === selectedBatchId)?.quantity : selectedProduct?.stock}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">سبب الإعدام *</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as 'expired' | 'damaged')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="expired">منتهي الصلاحية</option>
                    <option value="damaged">تالف / مكسور</option>
                  </select>
                </div>
              </div>

              {selectedProduct && quantity && (
                <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm font-medium flex justify-between items-center border border-red-100">
                  <span>إجمالي التكلفة المهدرة:</span>
                  <span className="font-bold text-lg">{(Number(quantity) * selectedProduct.purchasePrice).toLocaleString()} ج.م</span>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={handleCloseModal} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  إلغاء
                </button>
                <button 
                  type="submit" 
                  disabled={!selectedProductId || !quantity}
                  className="flex-1 py-3 bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-bold transition-colors"
                >
                  تأكيد الإعدام
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
