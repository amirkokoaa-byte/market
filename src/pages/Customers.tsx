import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { UsersIcon, Plus, Search, Phone, MapPin, CreditCard, ArrowDownRight, Edit2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Customer } from '../types';

export const Customers = () => {
  const { customers, addCustomer, updateCustomer, addCustomerPayment } = useDatabase();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  
  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState('');

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCustomer) {
      updateCustomer(selectedCustomer.id, {
        name,
        phone,
        address,
        creditLimit: Number(creditLimit) || 0
      });
    } else {
      const newCustomer: Customer = {
        id: uuidv4(),
        name,
        phone,
        address,
        debt: 0,
        creditLimit: Number(creditLimit) || 0,
        createdAt: new Date().toISOString()
      };
      addCustomer(newCustomer);
    }
    closeModal();
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    
    addCustomerPayment(selectedCustomer.id, Number(paymentAmount));
    closePaymentModal();
  };

  const openAddModal = (customer?: Customer) => {
    if (customer) {
      setSelectedCustomer(customer);
      setName(customer.name);
      setPhone(customer.phone);
      setAddress(customer.address || '');
      setCreditLimit(customer.creditLimit?.toString() || '');
    } else {
      setSelectedCustomer(null);
      setName('');
      setPhone('');
      setAddress('');
      setCreditLimit('');
    }
    setShowAddModal(true);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setSelectedCustomer(null);
  };

  const openPaymentModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setPaymentAmount('');
    setShowPaymentModal(true);
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedCustomer(null);
  };

  const totalDebt = customers.reduce((sum, c) => sum + c.debt, 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">العملاء والآجل</h2>
          <p className="text-slate-500 mt-1">إدارة حسابات العملاء، المديونيات، والسداد</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => openAddModal()}
            className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-primary-700 transition-colors flex items-center gap-2 shadow-sm shadow-primary-600/20"
          >
            <Plus className="w-5 h-5" />
            إضافة عميل
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden md:col-span-1">
          <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
            <UsersIcon className="w-32 h-32" />
          </div>
          <div className="relative z-10">
            <p className="text-slate-300 font-medium mb-1">إجمالي الديون المستحقة</p>
            <h3 className="text-4xl font-black text-white">{totalDebt.toLocaleString()} <span className="text-xl text-slate-400 font-medium">ج.م</span></h3>
            <p className="text-slate-400 text-sm mt-4">لدى {customers.filter(c => c.debt > 0).length} عملاء</p>
          </div>
        </div>

        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center">
          <label className="block text-sm font-bold text-slate-700 mb-2">البحث عن عميل</label>
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم أو رقم الهاتف..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-12 pl-4 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 border-dashed">
            <UsersIcon className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            لا يوجد عملاء مضافين أو لا توجد نتائج للبحث
          </div>
        ) : (
          filteredCustomers.map(customer => (
            <div key={customer.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col transition-all hover:shadow-md">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-primary-50 text-primary-600 rounded-full flex items-center justify-center font-bold text-xl">
                  {customer.name.charAt(0)}
                </div>
                <button 
                  onClick={() => openAddModal(customer)}
                  className="text-slate-400 hover:text-primary-600 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
              
              <h3 className="font-bold text-lg text-slate-900 mb-1">{customer.name}</h3>
              <div className="space-y-2 mb-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span dir="ltr" className="text-right w-full">{customer.phone}</span>
                </div>
                {customer.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{customer.address}</span>
                  </div>
                )}
                {customer.creditLimit !== undefined && customer.creditLimit > 0 && (
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-slate-400" />
                    <span>الحد الائتماني: {customer.creditLimit.toLocaleString()} ج.م</span>
                  </div>
                )}
              </div>

                <div className="flex items-center gap-2 text-primary-600 font-medium">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>النقاط: {customer.points || 0} نقطة</span>
                </div>
              <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 font-medium mb-1">المديونية الحالية</p>
                  <p className={`font-black text-lg ${customer.debt > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {customer.debt.toLocaleString()} ج.م
                  </p>
                </div>
                <button 
                  onClick={() => openPaymentModal(customer)}
                  disabled={customer.debt <= 0}
                  className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ArrowDownRight className="w-4 h-4" />
                  تسديد
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="font-bold text-slate-900 text-lg mb-6 border-b border-slate-100 pb-4">
              {selectedCustomer ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم العميل *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">رقم الهاتف *</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none text-right"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">العنوان</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الحد الائتماني المسموح (ج.م)</label>
                <input
                  type="number"
                  min="0"
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  placeholder="0 (بدون حد)"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={closeModal} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-primary-600 text-white hover:bg-primary-700 rounded-xl font-bold transition-colors">
                  حفظ العميل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPaymentModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="font-bold text-slate-900 text-lg mb-2">تسديد مديونية عميل</h3>
            <p className="text-slate-500 text-sm mb-6 border-b border-slate-100 pb-4">
              العميل: {selectedCustomer.name} | المديونية: {selectedCustomer.debt.toLocaleString()} ج.م
            </p>
            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ المسدد (ج.م)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={selectedCustomer.debt}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-bold"
                  placeholder="0"
                />
                <p className="text-xs text-slate-500 mt-2">ملاحظة: سيتم إضافة هذا المبلغ تلقائياً إلى الخزينة الرئيسية.</p>
              </div>
              
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={closePaymentModal} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium transition-colors">
                  إلغاء
                </button>
                <button type="submit" className="flex-1 py-3 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl font-bold transition-colors">
                  تأكيد السداد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
