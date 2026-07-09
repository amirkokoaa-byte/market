import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Truck, Plus, FileText, Search, CreditCard, DollarSign } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Supplier, PurchaseInvoice, PurchaseItem, Product } from '../types';

export const Suppliers = () => {
  const { suppliers, purchases, products, addSupplier, addPurchase, addSupplierPayment, updateSupplier } = useDatabase();
  const [activeTab, setActiveTab] = useState<'suppliers' | 'purchases'>('suppliers');
  
  // Supplier Form State
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ name: '', phone: '', company: '', balance: '0' });
  const [searchTerm, setSearchTerm] = useState('');

  // Payment Form State
  const [paymentModalSupplier, setPaymentModalSupplier] = useState<Supplier | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  // Purchase Form State
  const [isAddingPurchase, setIsAddingPurchase] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    supplierId: '',
    discount: '0',
    paidAmount: '0',
    paymentMethod: 'cash' as 'cash' | 'card' | 'debt',
  });
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQuantity, setItemQuantity] = useState('1');
  const [itemCost, setItemCost] = useState('0');

  const filteredSuppliers = suppliers.filter(s => 
    s.name.includes(searchTerm) || (s.company && s.company.includes(searchTerm)) || s.phone.includes(searchTerm)
  );

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const newSupplier: Supplier = {
      id: uuidv4(),
      name: supplierForm.name,
      phone: supplierForm.phone,
      company: supplierForm.company,
      balance: Number(supplierForm.balance),
      createdAt: new Date().toISOString()
    };
    addSupplier(newSupplier);
    setIsAddingSupplier(false);
    setSupplierForm({ name: '', phone: '', company: '', balance: '0' });
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentModalSupplier && paymentAmount) {
      addSupplierPayment(paymentModalSupplier.id, Number(paymentAmount));
      setPaymentModalSupplier(null);
      setPaymentAmount('');
    }
  };

  const handleAddPurchaseItem = () => {
    if (!selectedProductId || !itemQuantity || !itemCost) return;
    
    const product = products.find(p => p.id === selectedProductId);
    if (!product) return;

    const newItem: PurchaseItem = {
      productId: selectedProductId,
      quantity: Number(itemQuantity),
      unitCost: Number(itemCost),
      total: Number(itemQuantity) * Number(itemCost)
    };

    setPurchaseItems([...purchaseItems, newItem]);
    setSelectedProductId('');
    setItemQuantity('1');
    setItemCost('0');
  };

  const removePurchaseItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== index));
  };

  const purchaseSubTotal = purchaseItems.reduce((sum, item) => sum + item.total, 0);
  const purchaseTotal = purchaseSubTotal - Number(purchaseForm.discount);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseForm.supplierId || purchaseItems.length === 0) {
      alert("الرجاء اختيار مورد وإضافة منتجات للفاتورة");
      return;
    }

    const newPurchase: PurchaseInvoice = {
      id: uuidv4(),
      supplierId: purchaseForm.supplierId,
      items: purchaseItems,
      subTotal: purchaseSubTotal,
      discount: Number(purchaseForm.discount),
      total: purchaseTotal,
      paidAmount: Number(purchaseForm.paidAmount),
      paymentMethod: purchaseForm.paymentMethod,
      date: new Date().toISOString()
    };

    addPurchase(newPurchase);
    setIsAddingPurchase(false);
    setPurchaseItems([]);
    setPurchaseForm({ supplierId: '', discount: '0', paidAmount: '0', paymentMethod: 'cash' });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إدارة الموردين والمشتريات</h2>
          <p className="text-slate-500 mt-1">سجل الموردين، حساباتهم، وفواتير الشراء التي تغذي المخزون تلقائياً</p>
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'suppliers' 
              ? 'border-primary-600 text-primary-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Truck className="w-4 h-4" />
          سجل الموردين
        </button>
        <button
          onClick={() => setActiveTab('purchases')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'purchases' 
              ? 'border-primary-600 text-primary-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText className="w-4 h-4" />
          فواتير المشتريات
        </button>
      </div>

      {activeTab === 'suppliers' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex justify-between items-center">
            <div className="relative max-w-md w-full">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث عن مورد..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg pl-4 pr-10 py-2 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
              />
            </div>
            <button 
              onClick={() => setIsAddingSupplier(!isAddingSupplier)}
              className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مورد جديد</span>
            </button>
          </div>

          {isAddingSupplier && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4">بيانات المورد</h3>
              <form onSubmit={handleAddSupplier} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">اسم المورد</label>
                    <input required type="text" value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">الهاتف</label>
                    <input required type="text" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">الشركة (اختياري)</label>
                    <input type="text" value={supplierForm.company} onChange={e => setSupplierForm({...supplierForm, company: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">الرصيد الافتتاحي (لنا عليه - لصالحه +)</label>
                    <input required type="number" value={supplierForm.balance} onChange={e => setSupplierForm({...supplierForm, balance: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button type="button" onClick={() => setIsAddingSupplier(false)} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors">إلغاء</button>
                  <button type="submit" className="px-4 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg font-medium transition-colors">حفظ المورد</button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 font-medium">اسم المورد</th>
                    <th className="px-6 py-4 font-medium">الشركة</th>
                    <th className="px-6 py-4 font-medium">الهاتف</th>
                    <th className="px-6 py-4 font-medium">الرصيد المستحق</th>
                    <th className="px-6 py-4 font-medium text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSuppliers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                        لا يوجد موردين
                      </td>
                    </tr>
                  ) : (
                    filteredSuppliers.map((supplier) => (
                      <tr key={supplier.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-900">{supplier.name}</td>
                        <td className="px-6 py-4 text-slate-600">{supplier.company || '—'}</td>
                        <td className="px-6 py-4 text-slate-600">{supplier.phone}</td>
                        <td className="px-6 py-4">
                          <span className={`font-bold ${supplier.balance > 0 ? 'text-red-600' : supplier.balance < 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                            {Math.abs(supplier.balance).toLocaleString()} ج.م
                            {supplier.balance > 0 ? ' (لصالحه)' : supplier.balance < 0 ? ' (لنا)' : ''}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button 
                            onClick={() => setPaymentModalSupplier(supplier)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg font-medium transition-colors text-xs"
                          >
                            <CreditCard className="w-3 h-3" />
                            دفع / تسديد
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'purchases' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-900">سجل فواتير المشتريات</h3>
            <button 
              onClick={() => setIsAddingPurchase(!isAddingPurchase)}
              className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>فاتورة شراء جديدة</span>
            </button>
          </div>

          {isAddingPurchase && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
                <FileText className="w-5 h-5 text-primary-600" />
                <h3 className="text-lg font-bold text-slate-900">إنشاء فاتورة شراء (تغذي المخزون مباشرة)</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">المورد</label>
                  <select 
                    value={purchaseForm.supplierId} 
                    onChange={e => setPurchaseForm({...purchaseForm, supplierId: e.target.value})} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                    required
                  >
                    <option value="">-- اختر المورد --</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} {s.company ? `(${s.company})` : ''}</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="font-medium text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> إضافة منتجات للفاتورة
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">المنتج</label>
                    <select 
                      value={selectedProductId} 
                      onChange={e => {
                        setSelectedProductId(e.target.value);
                        const p = products.find(prod => prod.id === e.target.value);
                        if (p) setItemCost(p.purchasePrice.toString());
                      }} 
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500/20 outline-none"
                    >
                      <option value="">-- اختر المنتج --</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name} - ({p.stock} متاح)</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">الكمية المستلمة</label>
                    <input type="number" min="1" value={itemQuantity} onChange={e => setItemQuantity(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500/20" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">تكلفة الوحدة</label>
                    <div className="flex gap-2">
                      <input type="number" min="0" step="0.01" value={itemCost} onChange={e => setItemCost(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary-500/20" />
                      <button type="button" onClick={handleAddPurchaseItem} className="px-3 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium">إضافة</button>
                    </div>
                  </div>
                </div>

                {purchaseItems.length > 0 && (
                  <div className="mt-4">
                    <table className="w-full text-sm text-right bg-white rounded-lg overflow-hidden border border-slate-200">
                      <thead className="bg-slate-100 text-slate-500">
                        <tr>
                          <th className="px-4 py-2 font-medium">المنتج</th>
                          <th className="px-4 py-2 font-medium">الكمية</th>
                          <th className="px-4 py-2 font-medium">سعر الوحدة</th>
                          <th className="px-4 py-2 font-medium">الإجمالي</th>
                          <th className="px-4 py-2 font-medium"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {purchaseItems.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.productId);
                          return (
                            <tr key={idx}>
                              <td className="px-4 py-2 font-medium">{p?.name}</td>
                              <td className="px-4 py-2">{item.quantity}</td>
                              <td className="px-4 py-2">{item.unitCost} ج.م</td>
                              <td className="px-4 py-2 font-bold">{item.total} ج.م</td>
                              <td className="px-4 py-2 text-center">
                                <button type="button" onClick={() => removePurchaseItem(idx)} className="text-red-500 hover:text-red-700 text-xs font-medium">حذف</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {purchaseItems.length > 0 && (
                <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">طريقة الدفع</label>
                      <select 
                        value={purchaseForm.paymentMethod} 
                        onChange={e => setPurchaseForm({...purchaseForm, paymentMethod: e.target.value as any})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                      >
                        <option value="cash">نقدي (كاش)</option>
                        <option value="debt">آجل (يضاف لمديونية المورد)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ المدفوع الان</label>
                      <input 
                        type="number" min="0" max={purchaseTotal}
                        value={purchaseForm.paidAmount} 
                        onChange={e => setPurchaseForm({...purchaseForm, paidAmount: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">خصم مكتسب (إن وجد)</label>
                      <input 
                        type="number" min="0" 
                        value={purchaseForm.discount} 
                        onChange={e => setPurchaseForm({...purchaseForm, discount: e.target.value})} 
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="bg-slate-900 text-white p-6 rounded-xl flex flex-col justify-center">
                    <div className="flex justify-between items-center mb-2 text-slate-400">
                      <span>المجموع الفرعي:</span>
                      <span>{purchaseSubTotal} ج.م</span>
                    </div>
                    <div className="flex justify-between items-center mb-4 text-slate-400">
                      <span>الخصم:</span>
                      <span>{purchaseForm.discount} ج.م</span>
                    </div>
                    <div className="flex justify-between items-center text-xl font-bold border-t border-slate-700 pt-4 mb-2">
                      <span>الإجمالي المطلوب:</span>
                      <span className="text-primary-400">{purchaseTotal} ج.م</span>
                    </div>
                    {purchaseForm.paymentMethod === 'debt' && (
                      <div className="flex justify-between items-center text-sm text-amber-400 mt-2">
                        <span>يضاف لرصيد المورد:</span>
                        <span>{purchaseTotal - Number(purchaseForm.paidAmount)} ج.م</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => {setIsAddingPurchase(false); setPurchaseItems([]);}} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors">إلغاء</button>
                <button type="button" onClick={handleAddPurchase} className="px-6 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg font-medium transition-colors">اعتماد وإضافة للمخزن</button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 font-medium">التاريخ</th>
                    <th className="px-6 py-4 font-medium">المورد</th>
                    <th className="px-6 py-4 font-medium">المنتجات</th>
                    <th className="px-6 py-4 font-medium">الإجمالي</th>
                    <th className="px-6 py-4 font-medium">طريقة الدفع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                        لا توجد فواتير مشتريات
                      </td>
                    </tr>
                  ) : (
                    purchases.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((purchase) => (
                      <tr key={purchase.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-slate-600">{new Date(purchase.date).toLocaleDateString('ar-EG')}</td>
                        <td className="px-6 py-4 font-medium text-slate-900">
                          {suppliers.find(s => s.id === purchase.supplierId)?.name || 'مورد محذوف'}
                        </td>
                        <td className="px-6 py-4 text-slate-600">{purchase.items.length} أصناف</td>
                        <td className="px-6 py-4 font-bold text-primary-600">{purchase.total.toLocaleString()} ج.م</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${purchase.paymentMethod === 'cash' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {purchase.paymentMethod === 'cash' ? 'نقدي' : 'آجل'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {paymentModalSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <h3 className="text-xl font-bold text-slate-900 mb-2">تسديد دفعة لمورد</h3>
              <p className="text-slate-500 mb-6">المورد: <strong className="text-slate-800">{paymentModalSupplier.name}</strong></p>
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 flex justify-between items-center">
                <span className="text-slate-600 font-medium">الرصيد الحالي المستحق:</span>
                <span className={`text-lg font-bold ${paymentModalSupplier.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {paymentModalSupplier.balance.toLocaleString()} ج.م
                </span>
              </div>

              <form onSubmit={handlePayment}>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-slate-700 mb-2">المبلغ المراد سداده</label>
                  <div className="relative">
                    <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      type="number" 
                      min="1" 
                      required 
                      value={paymentAmount} 
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl py-3 pr-10 pl-4 text-lg focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all"
                      placeholder="أدخل المبلغ..."
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => {setPaymentModalSupplier(null); setPaymentAmount('');}} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">إلغاء</button>
                  <button type="submit" className="flex-1 py-3 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl font-medium transition-colors">تأكيد السداد</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
