import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Search, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Sale, PurchaseInvoice, ReturnItem, SaleReturn, PurchaseReturnItem, PurchaseReturn } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const Returns = () => {
  const { sales, purchases, products, suppliers, currentUser, addSaleReturn, addPurchaseReturn } = useDatabase();
  
  const [activeTab, setActiveTab] = useState<'sales' | 'purchases'>('sales');
  
  // Sales Return State
  const [saleSearchId, setSaleSearchId] = useState('');
  const [foundSale, setFoundSale] = useState<Sale | null>(null);
  const [saleReturnQuantities, setSaleReturnQuantities] = useState<Record<string, number>>({});
  const [saleReturnSuccess, setSaleReturnSuccess] = useState(false);

  // Purchase Return State
  const [purchaseSearchId, setPurchaseSearchId] = useState('');
  const [foundPurchase, setFoundPurchase] = useState<PurchaseInvoice | null>(null);
  const [purchaseReturnQuantities, setPurchaseReturnQuantities] = useState<Record<string, number>>({});
  const [purchaseReturnSuccess, setPurchaseReturnSuccess] = useState(false);

  // Handle Sales Return Search
  const handleSearchSale = (e: React.FormEvent) => {
    e.preventDefault();
    setSaleReturnSuccess(false);
    // Find sale by checking if the id starts with the search string (since uuid is long, user might enter first part)
    const sale = sales.find(s => s.id.toLowerCase().startsWith(saleSearchId.toLowerCase()));
    if (sale) {
      setFoundSale(sale);
      setSaleReturnQuantities({});
    } else {
      setFoundSale(null);
      alert('لم يتم العثور على فاتورة بهذا الرقم');
    }
  };

  const handleSaleReturnQtyChange = (productId: string, qty: number, maxQty: number) => {
    if (qty < 0) qty = 0;
    if (qty > maxQty) qty = maxQty;
    setSaleReturnQuantities(prev => ({ ...prev, [productId]: qty }));
  };

  const submitSaleReturn = () => {
    if (!foundSale) return;

    const returnItems: ReturnItem[] = [];
    let totalReturnAmount = 0;

    foundSale.items.forEach(item => {
      const returnQty = saleReturnQuantities[item.productId] || 0;
      if (returnQty > 0) {
        // Calculate proportional total based on unit price 
        // (accounting for sale discounts is complex, we will refund unitPrice * qty)
        const total = item.unitPrice * returnQty;
        returnItems.push({
          productId: item.productId,
          quantity: returnQty,
          unitPrice: item.unitPrice,
          unitCost: item.unitCost,
          total: total
        });
        totalReturnAmount += total;
      }
    });

    if (returnItems.length === 0) {
      alert('الرجاء تحديد كميات للإرجاع');
      return;
    }

    const saleReturn: SaleReturn = {
      id: uuidv4(),
      saleId: foundSale.id,
      userId: currentUser?.id,
      items: returnItems,
      totalAmount: totalReturnAmount,
      date: new Date().toISOString(),
      refundMethod: foundSale.paymentMethod
    };

    addSaleReturn(saleReturn);
    setSaleReturnSuccess(true);
    setFoundSale(null);
    setSaleSearchId('');
  };


  // Handle Purchase Return Search
  const handleSearchPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    setPurchaseReturnSuccess(false);
    const purchase = purchases.find(p => p.id.toLowerCase().startsWith(purchaseSearchId.toLowerCase()));
    if (purchase) {
      setFoundPurchase(purchase);
      setPurchaseReturnQuantities({});
    } else {
      setFoundPurchase(null);
      alert('لم يتم العثور على فاتورة مشتريات بهذا الرقم');
    }
  };

  const handlePurchaseReturnQtyChange = (productId: string, qty: number, maxQty: number) => {
    if (qty < 0) qty = 0;
    if (qty > maxQty) qty = maxQty;
    setPurchaseReturnQuantities(prev => ({ ...prev, [productId]: qty }));
  };

  const submitPurchaseReturn = () => {
    if (!foundPurchase) return;

    const returnItems: PurchaseReturnItem[] = [];
    let totalReturnAmount = 0;

    foundPurchase.items.forEach(item => {
      const returnQty = purchaseReturnQuantities[item.productId] || 0;
      if (returnQty > 0) {
        const total = item.unitCost * returnQty;
        returnItems.push({
          productId: item.productId,
          quantity: returnQty,
          unitCost: item.unitCost,
          total: total
        });
        totalReturnAmount += total;
      }
    });

    if (returnItems.length === 0) {
      alert('الرجاء تحديد كميات للإرجاع');
      return;
    }

    const purchaseReturn: PurchaseReturn = {
      id: uuidv4(),
      purchaseInvoiceId: foundPurchase.id,
      supplierId: foundPurchase.supplierId,
      items: returnItems,
      totalAmount: totalReturnAmount,
      date: new Date().toISOString(),
      refundMethod: foundPurchase.paymentMethod
    };

    addPurchaseReturn(purchaseReturn);
    setPurchaseReturnSuccess(true);
    setFoundPurchase(null);
    setPurchaseSearchId('');
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">المرتجعات</h2>
        <p className="text-slate-500 mt-1">إدارة مرتجعات المبيعات للعملاء ومرتجعات المشتريات للموردين</p>
      </div>

      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('sales')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'sales' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <RotateCcw className="w-4 h-4" /> مرتجعات المبيعات
        </button>
        {['admin', 'manager'].includes(currentUser?.role || '') && (
          <button
            onClick={() => setActiveTab('purchases')}
            className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'purchases' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <RotateCcw className="w-4 h-4" /> مرتجعات المشتريات
          </button>
        )}
      </div>

      {activeTab === 'sales' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4">البحث عن فاتورة مبيعات</h3>
            <form onSubmit={handleSearchSale} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">رقم الفاتورة</label>
                <div className="relative">
                  <input
                    type="text"
                    value={saleSearchId}
                    onChange={(e) => setSaleSearchId(e.target.value)}
                    placeholder="أدخل أول أحرف من رقم الفاتورة..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-4 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    required
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors flex justify-center items-center gap-2">
                <Search className="w-4 h-4" /> بحث
              </button>
            </form>

            {saleReturnSuccess && (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900">تم الإرجاع بنجاح</h4>
                  <p className="text-xs text-emerald-700 mt-1">تم إعادة المنتجات للمخزن وخصم القيمة.</p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            {foundSale ? (
              <div className="space-y-6">
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">تفاصيل الفاتورة</h3>
                    <p className="text-sm text-slate-500">{new Date(foundSale.date).toLocaleString('ar-EG')}</p>
                  </div>
                  <div className="text-left">
                    <span className="block text-2xl font-black text-primary-600">{foundSale.total.toLocaleString()} ج.م</span>
                    <span className="inline-block mt-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                      دفع {foundSale.paymentMethod === 'cash' ? 'نقدي' : 'بطاقة ائتمان'}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 font-medium rounded-r-lg">المنتج</th>
                        <th className="px-4 py-3 font-medium">الكمية المباعة</th>
                        <th className="px-4 py-3 font-medium">سعر الوحدة</th>
                        <th className="px-4 py-3 font-medium rounded-l-lg w-40 text-center">الكمية المرتجعة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {foundSale.items.map(item => {
                        const product = products.find(p => p.id === item.productId);
                        return (
                          <tr key={item.productId} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 font-medium">{product?.name || 'منتج غير معروف'}</td>
                            <td className="px-4 py-3">{item.quantity}</td>
                            <td className="px-4 py-3">{item.unitPrice.toLocaleString()} ج.م</td>
                            <td className="px-4 py-3 text-center">
                              <input
                                type="number"
                                min="0"
                                max={item.quantity}
                                value={saleReturnQuantities[item.productId] || 0}
                                onChange={(e) => handleSaleReturnQtyChange(item.productId, parseInt(e.target.value) || 0, item.quantity)}
                                className="w-20 border border-slate-200 rounded p-1 text-center focus:ring-2 focus:ring-primary-500 outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end pt-4">
                  <button 
                    onClick={submitSaleReturn}
                    className="py-2.5 px-6 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> تأكيد الإرجاع
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400">
                <Search className="w-12 h-12 mb-4 text-slate-200" />
                <p>ابحث عن فاتورة مبيعات لعرض تفاصيلها هنا وإجراء المرتجعات.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'purchases' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4">البحث عن فاتورة مشتريات</h3>
            <form onSubmit={handleSearchPurchase} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">رقم الفاتورة</label>
                <div className="relative">
                  <input
                    type="text"
                    value={purchaseSearchId}
                    onChange={(e) => setPurchaseSearchId(e.target.value)}
                    placeholder="أدخل أول أحرف من رقم الفاتورة..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-4 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    required
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors flex justify-center items-center gap-2">
                <Search className="w-4 h-4" /> بحث
              </button>
            </form>

            {purchaseReturnSuccess && (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900">تم الإرجاع بنجاح</h4>
                  <p className="text-xs text-emerald-700 mt-1">تم خصم المنتجات من المخزن وتحديث رصيد المورد.</p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            {foundPurchase ? (
              <div className="space-y-6">
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">تفاصيل الفاتورة</h3>
                    <p className="text-sm text-slate-500">{new Date(foundPurchase.date).toLocaleString('ar-EG')}</p>
                    {suppliers.find(s => s.id === foundPurchase.supplierId) && (
                      <p className="text-sm font-medium text-primary-700 mt-1">المورد: {suppliers.find(s => s.id === foundPurchase.supplierId)?.name}</p>
                    )}
                  </div>
                  <div className="text-left">
                    <span className="block text-2xl font-black text-primary-600">{foundPurchase.total.toLocaleString()} ج.م</span>
                    <span className="inline-block mt-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                      دفع {foundPurchase.paymentMethod === 'cash' ? 'نقدي' : 'آجل'}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 font-medium rounded-r-lg">المنتج</th>
                        <th className="px-4 py-3 font-medium">الكمية المشتراة</th>
                        <th className="px-4 py-3 font-medium">تكلفة الوحدة</th>
                        <th className="px-4 py-3 font-medium rounded-l-lg w-40 text-center">الكمية المرتجعة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {foundPurchase.items.map(item => {
                        const product = products.find(p => p.id === item.productId);
                        return (
                          <tr key={item.productId} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 font-medium">{product?.name || 'منتج غير معروف'}</td>
                            <td className="px-4 py-3">{item.quantity}</td>
                            <td className="px-4 py-3">{item.unitCost.toLocaleString()} ج.م</td>
                            <td className="px-4 py-3 text-center">
                              <input
                                type="number"
                                min="0"
                                max={item.quantity}
                                value={purchaseReturnQuantities[item.productId] || 0}
                                onChange={(e) => handlePurchaseReturnQtyChange(item.productId, parseInt(e.target.value) || 0, item.quantity)}
                                className="w-20 border border-slate-200 rounded p-1 text-center focus:ring-2 focus:ring-primary-500 outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end pt-4">
                  <button 
                    onClick={submitPurchaseReturn}
                    className="py-2.5 px-6 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> تأكيد إرجاع المشتريات
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400">
                <Search className="w-12 h-12 mb-4 text-slate-200" />
                <p>ابحث عن فاتورة مشتريات لعرض تفاصيلها هنا وإجراء المرتجعات.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
