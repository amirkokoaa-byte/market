import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Receipt, Plus, Building2, Zap, Users, Package, MoreHorizontal, Calendar, Trash2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Expense } from '../types';

const expenseCategories = [
  { id: 'rent', label: 'إيجار', icon: Building2 },
  { id: 'utilities', label: 'كهرباء ومياه', icon: Zap },
  { id: 'salaries', label: 'رواتب وأجور', icon: Users },
  { id: 'supplies', label: 'نثريات', icon: Package },
  { id: 'other', label: 'أخرى', icon: MoreHorizontal }
];

export const Expenses = () => {
  const { expenses, addExpense, currentUser, users } = useDatabase();
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form State
  const [category, setCategory] = useState(expenseCategories[0].id);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    const newExpense: Expense = {
      id: uuidv4(),
      category: expenseCategories.find(c => c.id === category)?.label || 'أخرى',
      amount: Number(amount),
      description,
      date: new Date(date).toISOString(),
      userId: currentUser.id
    };

    addExpense(newExpense);
    setShowAddForm(false);
    setAmount('');
    setDescription('');
  };

  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">المصروفات العامة</h2>
          <p className="text-slate-500 mt-1">إدارة المصروفات اليومية والنثريات</p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-primary-700 transition-colors flex items-center gap-2 shadow-sm shadow-primary-600/20"
        >
          <Plus className="w-5 h-5" />
          إضافة مصروف
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in zoom-in-95 duration-200">
          <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary-500" /> تسجيل مصروف جديد
            </h3>
            <button onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600">
              إغلاق
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
                <div className="relative">
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pr-10 pl-4 focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">القسم / التصنيف</label>
                <div className="grid grid-cols-2 gap-3">
                  {expenseCategories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`flex items-center gap-2 p-3 rounded-xl border text-sm font-medium transition-colors ${
                        category === cat.id 
                          ? 'border-primary-500 bg-primary-50 text-primary-700' 
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <cat.icon className="w-4 h-4" />
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (ج.م)</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-4 focus:ring-2 focus:ring-primary-500 outline-none text-lg font-bold"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">البيان / التفاصيل</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-4 focus:ring-2 focus:ring-primary-500 outline-none min-h-[100px]"
                  placeholder="اكتب تفاصيل المصروف هنا..."
                />
              </div>
              <div className="pt-2">
                <button type="submit" className="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors">
                  حفظ المصروف
                </button>
                <p className="text-xs text-center text-slate-500 mt-3">سيتم خصم المبلغ تلقائياً من الخزينة الرئيسية.</p>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">التاريخ</th>
                <th className="px-6 py-4 font-medium">التصنيف</th>
                <th className="px-6 py-4 font-medium">البيان</th>
                <th className="px-6 py-4 font-medium">المبلغ</th>
                <th className="px-6 py-4 font-medium">بواسطة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedExpenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <Receipt className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                    لا توجد مصروفات مسجلة
                  </td>
                </tr>
              ) : (
                sortedExpenses.map(expense => {
                  const user = users.find(u => u.id === expense.userId);
                  const Icon = expenseCategories.find(c => c.label === expense.category)?.icon || Receipt;
                  return (
                    <tr key={expense.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-slate-600">{new Date(expense.date).toLocaleDateString('ar-EG')}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium text-xs">
                          <Icon className="w-3.5 h-3.5" />
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{expense.description}</td>
                      <td className="px-6 py-4 font-bold text-red-600">
                        {expense.amount.toLocaleString()} ج.م
                      </td>
                      <td className="px-6 py-4 text-slate-500">{user?.name || 'مستخدم غير معروف'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
