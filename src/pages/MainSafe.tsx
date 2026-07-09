import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Wallet, ArrowDownRight, ArrowUpRight, Plus, Minus, Banknote, Calendar } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { SafeTransaction } from '../types';

export const MainSafe = () => {
  const { safeTransactions, safeBalance, currentUser, users, addSafeTransaction } = useDatabase();
  const [showManualForm, setShowManualForm] = useState(false);
  
  const [type, setType] = useState<'in' | 'out'>('in');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    if (type === 'out' && Number(amount) > safeBalance) {
      if (!window.confirm('المبلغ المطلوب سحبه أكبر من رصيد الخزينة الحالي. هل تريد الاستمرار؟')) {
        return;
      }
    }

    const transaction: SafeTransaction = {
      id: uuidv4(),
      type,
      amount: Number(amount),
      description,
      source: 'manual',
      date: new Date().toISOString(),
      userId: currentUser.id
    };

    addSafeTransaction(transaction);
    setShowManualForm(false);
    setAmount('');
    setDescription('');
  };

  const sortedTransactions = [...safeTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">الخزينة الرئيسية</h2>
          <p className="text-slate-500 mt-1">إدارة السيولة النقدية، السحب، والإيداع</p>
        </div>
        <button 
          onClick={() => setShowManualForm(!showManualForm)}
          className="bg-slate-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <Wallet className="w-5 h-5" />
          إيداع / سحب يدوي
        </button>
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Banknote className="w-48 h-48" />
        </div>
        <div className="relative z-10">
          <p className="text-slate-300 font-medium mb-2 text-lg">الرصيد الحالي بالخزينة</p>
          <h3 className="text-5xl font-black">{safeBalance.toLocaleString()} <span className="text-2xl text-slate-400 font-medium">ج.م</span></h3>
          <div className="flex gap-4 mt-8">
            <div className="bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm border border-white/10">
              <p className="text-slate-300 text-sm mb-1">إجمالي الوارد اليوم</p>
              <p className="text-xl font-bold text-emerald-400">
                +{safeTransactions.filter(t => t.type === 'in' && t.date.startsWith(new Date().toISOString().split('T')[0])).reduce((s, t) => s + t.amount, 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm border border-white/10">
              <p className="text-slate-300 text-sm mb-1">إجمالي المنصرف اليوم</p>
              <p className="text-xl font-bold text-red-400">
                -{safeTransactions.filter(t => t.type === 'out' && t.date.startsWith(new Date().toISOString().split('T')[0])).reduce((s, t) => s + t.amount, 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showManualForm && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in zoom-in-95 duration-200">
          <h3 className="font-bold text-slate-900 text-lg mb-6 border-b border-slate-100 pb-4">إجراء عملية يدوية</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">نوع العملية</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('in')}
                  className={`flex justify-center py-2.5 rounded-lg border text-sm font-bold transition-colors ${
                    type === 'in' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  إيداع
                </button>
                <button
                  type="button"
                  onClick={() => setType('out')}
                  className={`flex justify-center py-2.5 rounded-lg border text-sm font-bold transition-colors ${
                    type === 'out' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  سحب
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (ج.م)</label>
              <input
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none font-bold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">البيان (سبب السحب/الإيداع)</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-4 focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="مثال: زيادة رأس المال، عهدة..."
              />
            </div>
            <div>
              <button type="submit" className={`w-full py-2.5 text-white rounded-lg font-bold transition-colors ${type === 'in' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}>
                تأكيد العملية
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-bold text-slate-900">سجل حركات الخزينة</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="text-xs text-slate-500 uppercase bg-white border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-medium">الوقت والتاريخ</th>
                <th className="px-6 py-4 font-medium">النوع</th>
                <th className="px-6 py-4 font-medium">المبلغ</th>
                <th className="px-6 py-4 font-medium">البيان / التفاصيل</th>
                <th className="px-6 py-4 font-medium">المصدر</th>
                <th className="px-6 py-4 font-medium">المستخدم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {sortedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">لا توجد حركات مسجلة بالخزينة حتى الآن</td>
                </tr>
              ) : (
                sortedTransactions.map(t => {
                  const user = users.find(u => u.id === t.userId);
                  const isIn = t.type === 'in';
                  
                  const getSourceLabel = (source: string) => {
                    switch(source) {
                      case 'shift_close': return 'تقفيل وردية';
                      case 'supplier_payment': return 'دفعة مورد';
                      case 'expense': return 'مصروفات عامة';
                      case 'manual': return 'يدوي';
                      case 'cash_purchase': return 'مشتريات نقدية';
                      case 'cash_return': return 'مرتجع مشتريات نقدي';
                      default: return source;
                    }
                  };

                  return (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-900">{new Date(t.date).toLocaleDateString('ar-EG')}</span>
                          <span className="text-xs text-slate-500">{new Date(t.date).toLocaleTimeString('ar-EG')}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${isIn ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {isIn ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {isIn ? 'إيداع / وارد' : 'سحب / منصرف'}
                        </span>
                      </td>
                      <td className={`px-6 py-4 font-black ${isIn ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isIn ? '+' : '-'}{t.amount.toLocaleString()} ج.م
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{t.description}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs">{getSourceLabel(t.source)}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{user?.name || '-'}</td>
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
