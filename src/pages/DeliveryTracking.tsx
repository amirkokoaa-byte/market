import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Bike, Search, Check, Clock, Truck, DollarSign, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export const DeliveryTracking = () => {
  const { sales, updateSale, users, addSafeTransaction } = useDatabase();
  const [activeTab, setActiveTab] = useState<'pending' | 'on_the_way' | 'delivered'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const deliveryBoys = users.filter(u => u.role === 'delivery');
  
  const deliveryOrders = sales.filter(s => s.isDelivery && (!s.deliveryStatus || s.deliveryStatus !== 'settled'));

  const filteredOrders = deliveryOrders.filter(o => {
    const matchesTab = 
      (activeTab === 'pending' && (!o.deliveryStatus || o.deliveryStatus === 'processing')) ||
      (activeTab === 'on_the_way' && o.deliveryStatus === 'on_the_way') ||
      (activeTab === 'delivered' && o.deliveryStatus === 'delivered');
    const matchesSearch = o.customerName?.includes(searchQuery) || o.customerPhone?.includes(searchQuery) || o.id.includes(searchQuery);
    return matchesTab && matchesSearch;
  });

  const handleAssignBoy = (orderId: string, boyId: string) => {
    updateSale(orderId, { deliveryBoyId: boyId, deliveryStatus: 'on_the_way' });
  };

  const handleMarkDelivered = (orderId: string) => {
    updateSale(orderId, { deliveryStatus: 'delivered' });
  };

  const handleSettleOrder = (order: any) => {
    if (window.confirm('تأكيد استلام النقدية من الطيار وتسويه الطلب؟')) {
      updateSale(order.id, { deliveryStatus: 'settled', paidAmount: order.total });
      addSafeTransaction({
        id: uuidv4(),
        type: 'in',
        amount: order.total,
        date: new Date().toISOString(),
        description: `تسوية طلب دليفري رقم #${order.id.split('-')[0]}`,
        userId: order.userId || ''
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">متابعة الدليفري</h2>
          <p className="text-slate-500 mt-1">إدارة الطلبات، وتعيين الطيارين وتسوية الحسابات</p>
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('pending')}
          className={`pb-4 px-2 font-medium text-sm transition-colors relative ${
            activeTab === 'pending' ? 'text-primary-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          قيد التجهيز
          {activeTab === 'pending' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 rounded-t-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('on_the_way')}
          className={`pb-4 px-2 font-medium text-sm transition-colors relative ${
            activeTab === 'on_the_way' ? 'text-orange-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          في الطريق
          {activeTab === 'on_the_way' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-600 rounded-t-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('delivered')}
          className={`pb-4 px-2 font-medium text-sm transition-colors relative ${
            activeTab === 'delivered' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          تم التسليم (بانتظار التسوية)
          {activeTab === 'delivered' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-t-full" />
          )}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex gap-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="بحث بالاسم، الجوال، رقم الطلب..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-10 pl-4 outline-none focus:border-primary-500 transition-all"
            />
          </div>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-500">
              <Bike className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              لا توجد طلبات في هذه الحالة
            </div>
          ) : (
            filteredOrders.map(order => (
              <div key={order.id} className="border border-slate-200 rounded-xl p-4 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs text-slate-500 font-mono">#{order.id.split('-')[0]}</span>
                    <h3 className="font-bold text-lg mt-1">{order.customerName || 'عميل'}</h3>
                  </div>
                  <span className="bg-primary-50 text-primary-700 font-bold px-3 py-1 rounded-lg text-sm">
                    {order.total.toLocaleString()} ج.م
                  </span>
                </div>
                
                <div className="text-sm text-slate-600 space-y-1">
                  <p><strong>الجوال:</strong> <span dir="ltr">{order.customerPhone || '---'}</span></p>
                  <p><strong>العنوان:</strong> {order.customerAddress || '---'}</p>
                </div>

                <div className="mt-auto pt-3 border-t border-slate-100">
                  {activeTab === 'pending' && (
                    <div className="flex items-center gap-2">
                      <select 
                        className="flex-1 border border-slate-200 rounded-lg py-2 px-3 text-sm outline-none focus:border-primary-500"
                        onChange={(e) => {
                          if (e.target.value) handleAssignBoy(order.id, e.target.value);
                        }}
                        defaultValue=""
                      >
                        <option value="" disabled>تعيين طيار الدليفري...</option>
                        {deliveryBoys.map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeTab === 'on_the_way' && (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm text-orange-600 font-medium flex items-center gap-1">
                        <Truck className="w-4 h-4" /> 
                        مع الطيار: {users.find(u => u.id === order.deliveryBoyId)?.name}
                      </span>
                      <button 
                        onClick={() => handleMarkDelivered(order.id)}
                        className="w-full bg-emerald-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors flex justify-center items-center gap-1"
                      >
                        <Check className="w-4 h-4" /> تم التسليم للعميل
                      </button>
                    </div>
                  )}

                  {activeTab === 'delivered' && (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm text-emerald-600 font-medium flex items-center gap-1">
                        <Check className="w-4 h-4" /> تم التسليم
                      </span>
                      <button 
                        onClick={() => handleSettleOrder(order)}
                        className="w-full bg-slate-900 text-white py-2 rounded-lg text-sm font-bold hover:bg-slate-800 transition-colors flex justify-center items-center gap-1"
                      >
                        <DollarSign className="w-4 h-4" /> استلام العهدة وتسوية الطلب
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
