import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Plus, Search, Edit2, Trash2, AlertTriangle, PackageSearch } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Product } from '../types';

export const Products = () => {
  const { products, categories, addProduct, updateProduct, deleteProduct } = useDatabase();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'alerts'>('list');
  
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    categoryId: '',
    purchasePrice: '',
    salePrice: '',
    stock: '',
    minStock: '',
    hasExpiryDate: false,
    expiryDate: ''
  });

  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      barcode: product.barcode,
      categoryId: product.categoryId,
      purchasePrice: product.purchasePrice.toString(),
      salePrice: product.salePrice.toString(),
      stock: product.stock.toString(),
      minStock: product.minStock.toString(),
      hasExpiryDate: product.hasExpiryDate || false,
      expiryDate: ''
    });
    setEditingProductId(product.id);
    setIsAdding(true);
    setActiveTab('list');
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingProductId(null);
    setFormData({ name: '', barcode: '', categoryId: '', purchasePrice: '', salePrice: '', stock: '', minStock: '', hasExpiryDate: false, expiryDate: '' });
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.barcode.includes(searchTerm)
  );

  const today = new Date();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(today.getDate() + 30);

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  const expiringProducts = products.filter(p => {
    if (!p.hasExpiryDate || !p.batches) return false;
    return p.batches.some(b => {
      if (b.quantity <= 0) return false;
      const expDate = new Date(b.expiryDate);
      return expDate <= thirtyDaysFromNow;
    });
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingProductId) {
      const existingProduct = products.find(p => p.id === editingProductId);
      let updatedBatches = existingProduct?.batches ? [...existingProduct.batches] : [];
      
      // If they provided a new expiry date when editing, add it as a new batch
      if (formData.hasExpiryDate && formData.expiryDate) {
        updatedBatches.push({
          id: uuidv4(),
          quantity: Number(formData.stock) - (existingProduct?.stock || 0),
          expiryDate: formData.expiryDate
        });
      }

      updateProduct(editingProductId, {
        name: formData.name,
        barcode: formData.barcode,
        categoryId: formData.categoryId,
        purchasePrice: Number(formData.purchasePrice),
        salePrice: Number(formData.salePrice),
        stock: Number(formData.stock),
        minStock: Number(formData.minStock),
        hasExpiryDate: formData.hasExpiryDate,
        batches: updatedBatches,
        updatedAt: new Date().toISOString(),
      });
    } else {
      let initialBatches = [];
      if (formData.hasExpiryDate && formData.expiryDate) {
        initialBatches.push({
          id: uuidv4(),
          quantity: Number(formData.stock),
          expiryDate: formData.expiryDate
        });
      }

      const newProduct: Product = {
        id: uuidv4(),
        name: formData.name,
        barcode: formData.barcode,
        categoryId: formData.categoryId,
        purchasePrice: Number(formData.purchasePrice),
        salePrice: Number(formData.salePrice),
        stock: Number(formData.stock),
        minStock: Number(formData.minStock),
        hasExpiryDate: formData.hasExpiryDate,
        batches: initialBatches,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      addProduct(newProduct);
    }
    
    setIsAdding(false);
    setEditingProductId(null);
    setFormData({ name: '', barcode: '', categoryId: '', purchasePrice: '', salePrice: '', stock: '', minStock: '', hasExpiryDate: false, expiryDate: '' });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إدارة المخازن والمنتجات</h2>
          <p className="text-slate-500 mt-1">إضافة وتعديل ومراقبة المخزون والصلاحية</p>
        </div>
        <button 
          onClick={() => {
            if (isAdding) {
              handleCancel();
            } else {
              setIsAdding(true);
            }
          }}
          className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>{isAdding ? 'إلغاء' : 'إضافة منتج جديد'}</span>
        </button>
      </div>

      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('list')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'list' 
              ? 'border-primary-600 text-primary-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <PackageSearch className="w-4 h-4" />
          قائمة المنتجات
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'alerts' 
              ? 'border-red-600 text-red-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          تنبيهات النواقص والصلاحية
          {(lowStockProducts.length > 0 || expiringProducts.length > 0) && (
            <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full text-xs">
              {lowStockProducts.length + expiringProducts.length}
            </span>
          )}
        </button>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in">
          <h3 className="text-lg font-bold text-slate-900 mb-4">
            {editingProductId ? 'تعديل المنتج' : 'تفاصيل المنتج الجديد'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم المنتج</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الباركود</label>
                <input required type="text" value={formData.barcode} onChange={e => setFormData({...formData, barcode: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">التصنيف</label>
                <select required value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all">
                  <option value="">اختر تصنيف...</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  {/* Fallback option to allow adding product if no categories exist yet */}
                  {categories.length === 0 && <option value="general">عام</option>}
                </select>
              </div>
              <div>
                <label className="flex items-center gap-2 block text-sm font-medium text-slate-700 mb-2">
                  <input type="checkbox" checked={formData.hasExpiryDate} onChange={e => setFormData({...formData, hasExpiryDate: e.target.checked})} className="rounded text-primary-600 focus:ring-primary-500" />
                  المنتج له تاريخ صلاحية؟
                </label>
                {formData.hasExpiryDate && (
                  <input type="date" value={formData.expiryDate} onChange={e => setFormData({...formData, expiryDate: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" dir="ltr" style={{ textAlign: 'right' }} />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">سعر الشراء</label>
                <input required type="number" min="0" step="0.01" value={formData.purchasePrice} onChange={e => setFormData({...formData, purchasePrice: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">سعر البيع</label>
                <input required type="number" min="0" step="0.01" value={formData.salePrice} onChange={e => setFormData({...formData, salePrice: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الكمية المتاحة</label>
                <input required type="number" min="0" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الحد الأدنى للتنبيه</label>
                <input required type="number" min="0" value={formData.minStock} onChange={e => setFormData({...formData, minStock: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={handleCancel} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg font-medium transition-colors">
                {editingProductId ? 'تحديث المنتج' : 'حفظ المنتج'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'list' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <div className="relative max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث بالاسم أو الباركود..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg pl-4 pr-10 py-2 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-6 py-4 font-medium">الباركود</th>
                  <th className="px-6 py-4 font-medium">المنتج</th>
                  <th className="px-6 py-4 font-medium">سعر الشراء</th>
                  <th className="px-6 py-4 font-medium">سعر البيع</th>
                  <th className="px-6 py-4 font-medium">الصلاحية</th>
                  <th className="px-6 py-4 font-medium">المخزون</th>
                  <th className="px-6 py-4 font-medium text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                      لا توجد منتجات مطابقة للبحث
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-slate-500">{product.barcode}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{product.name}</td>
                      <td className="px-6 py-4 text-slate-600">{product.purchasePrice.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-primary-600 font-medium">{product.salePrice.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4 text-slate-600">
                        {product.hasExpiryDate ? (
                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-amber-600">له صلاحية</span>
                            <span className="text-[10px] text-slate-400">{product.batches?.length || 0} تشغيلات</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-bold ${
                          product.stock <= product.minStock ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => handleEdit(product)}
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => deleteProduct(product.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          {/* Low Stock Alerts */}
          <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-red-700 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              تنبيهات النواقص
            </h3>
            {lowStockProducts.length === 0 ? (
              <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                لا توجد نواقص في المخزون حالياً
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.map(product => (
                  <div key={product.id} className="flex items-center justify-between p-4 rounded-xl border border-red-100 bg-red-50/50">
                    <div>
                      <h4 className="font-medium text-slate-900">{product.name}</h4>
                      <p className="text-sm text-slate-500 mt-0.5">الباركود: {product.barcode}</p>
                      <p className="text-xs text-red-600 mt-1">الحد الأدنى: {product.minStock}</p>
                    </div>
                    <div className="text-center">
                      <span className="block text-2xl font-black text-red-600">{product.stock}</span>
                      <span className="text-xs text-red-500 uppercase tracking-wider font-medium">الكمية</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Expiry Alerts */}
          <div className="bg-white rounded-2xl border border-amber-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-amber-700 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              تنبيهات الصلاحية (30 يوم)
            </h3>
            {expiringProducts.length === 0 ? (
              <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                لا توجد منتجات قاربت على الانتهاء
              </div>
            ) : (
              <div className="space-y-3">
                {expiringProducts.flatMap(product => {
                  return (product.batches || [])
                    .filter(b => b.quantity > 0 && new Date(b.expiryDate) <= thirtyDaysFromNow)
                    .map(batch => {
                      const isExpired = new Date(batch.expiryDate) < today;
                      return (
                        <div key={`${product.id}-${batch.id}`} className={`flex items-center justify-between p-4 rounded-xl border ${isExpired ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                          <div>
                            <h4 className="font-medium text-slate-900">{product.name}</h4>
                            <p className="text-sm text-slate-500 mt-0.5">الباركود: {product.barcode}</p>
                            <p className={`text-xs mt-1 font-bold ${isExpired ? 'text-red-600' : 'text-amber-600'}`}>
                              {isExpired ? 'منتهي الصلاحية' : 'قارب على الانتهاء'} (الكمية: {batch.quantity})
                            </p>
                          </div>
                          <div className="text-left">
                            <span className={`block font-bold ${isExpired ? 'text-red-600' : 'text-amber-700'}`}>
                              {new Date(batch.expiryDate).toLocaleDateString('ar-EG')}
                            </span>
                            <span className="text-xs text-slate-500 font-medium">تاريخ الانتهاء</span>
                          </div>
                        </div>
                      );
                    });
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
