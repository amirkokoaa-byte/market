import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { BarChart3, Clock, DollarSign, Calendar, FileDown, Printer, Users } from 'lucide-react';
import { Sale, PurchaseInvoice, Shift } from '../types';

export const Reports = () => {
  const { sales, purchases, shifts, users, salesReturns, purchaseReturns, expenses, damageRecords, stocktakes } = useDatabase();
  const [reportType, setReportType] = useState<'daily' | 'monthly' | 'shifts'>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // Print helper
  const handlePrint = () => {
    window.print();
  };

  const calculateDailyStats = (dateStr: string) => {
    const daySales = sales.filter(s => s.date.startsWith(dateStr));
    const dayPurchases = purchases.filter(p => p.date.startsWith(dateStr));
    const daySalesReturns = salesReturns.filter(s => s.date.startsWith(dateStr));
    const dayPurchaseReturns = purchaseReturns.filter(p => p.date.startsWith(dateStr));
    const dayDamages = damageRecords.filter(d => d.date.startsWith(dateStr));
    const dayStocktakes = stocktakes.filter(s => s.date.startsWith(dateStr) && s.status === 'completed');

    const totalSales = daySales.reduce((sum, s) => sum + s.total, 0);
    const totalPurchases = dayPurchases.reduce((sum, p) => sum + p.total, 0);
    
    const totalSalesReturns = daySalesReturns.reduce((sum, r) => sum + r.totalAmount, 0);
    const totalPurchaseReturns = dayPurchaseReturns.reduce((sum, p) => sum + p.totalAmount, 0);
    const totalDamages = dayDamages.reduce((sum, d) => sum + (d.quantity * d.unitCost), 0);
    const stocktakeShortage = dayStocktakes.reduce((sum, s) => sum + s.totalShortageValue, 0);
    const stocktakeSurplus = dayStocktakes.reduce((sum, s) => sum + s.totalSurplusValue, 0);

    const totalPointsDiscount = daySales.reduce((sum, s) => sum + (s.pointsDiscountAmount || 0), 0);

    const netSales = totalSales - totalSalesReturns;
    const netPurchases = totalPurchases - totalPurchaseReturns;

    // Profit Calculation (Sale price - Cost price for all items sold)
    let totalProfit = 0;
    daySales.forEach(sale => {
      sale.items.forEach(item => {
        const cost = item.unitCost || 0;
        const profit = (item.unitPrice - cost) * item.quantity;
        totalProfit += profit;
      });
      // Deduct sale discount from profit (assuming discount eats into profit)
      totalProfit -= (sale.discount || 0);
    });

    // Deduct profit lost from returns
    daySalesReturns.forEach(ret => {
      ret.items.forEach(item => {
        const cost = item.unitCost || 0;
        const profitLoss = (item.unitPrice - cost) * item.quantity;
        totalProfit -= profitLoss;
      });
    });

    const dayExpenses = expenses.filter(e => e.date.startsWith(dateStr));
    const totalExpenses = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = Number((totalProfit - totalExpenses - totalDamages - stocktakeShortage + stocktakeSurplus).toFixed(2));

    return { totalSales, totalPurchases, netSales, netPurchases, totalSalesReturns, totalPurchaseReturns, totalDamages, stocktakeShortage, stocktakeSurplus, totalProfit, totalExpenses, netProfit, salesCount: daySales.length, returnCount: daySalesReturns.length, totalPointsDiscount };
  };

  const calculateMonthlyStats = (monthStr: string) => {
    const monthSales = sales.filter(s => s.date.startsWith(monthStr));
    const monthPurchases = purchases.filter(p => p.date.startsWith(monthStr));
    const monthSalesReturns = salesReturns.filter(s => s.date.startsWith(monthStr));
    const monthPurchaseReturns = purchaseReturns.filter(p => p.date.startsWith(monthStr));
    const monthDamages = damageRecords.filter(d => d.date.startsWith(monthStr));
    const monthStocktakes = stocktakes.filter(s => s.date.startsWith(monthStr) && s.status === 'completed');

    const totalSales = monthSales.reduce((sum, s) => sum + s.total, 0);
    const totalPurchases = monthPurchases.reduce((sum, p) => sum + p.total, 0);
    
    const totalSalesReturns = monthSalesReturns.reduce((sum, r) => sum + r.totalAmount, 0);
    const totalPurchaseReturns = monthPurchaseReturns.reduce((sum, p) => sum + p.totalAmount, 0);
    const totalDamages = monthDamages.reduce((sum, d) => sum + (d.quantity * d.unitCost), 0);
    const stocktakeShortage = monthStocktakes.reduce((sum, s) => sum + s.totalShortageValue, 0);
    const stocktakeSurplus = monthStocktakes.reduce((sum, s) => sum + s.totalSurplusValue, 0);

    const totalPointsDiscount = monthSales.reduce((sum, s) => sum + (s.pointsDiscountAmount || 0), 0);

    const netSales = totalSales - totalSalesReturns;
    const netPurchases = totalPurchases - totalPurchaseReturns;

    let totalProfit = 0;
    monthSales.forEach(sale => {
      sale.items.forEach(item => {
        const cost = item.unitCost || 0;
        const profit = (item.unitPrice - cost) * item.quantity;
        totalProfit += profit;
      });
      totalProfit -= (sale.discount || 0);
    });

    monthSalesReturns.forEach(ret => {
      ret.items.forEach(item => {
        const cost = item.unitCost || 0;
        const profitLoss = (item.unitPrice - cost) * item.quantity;
        totalProfit -= profitLoss;
      });
    });

    const monthExpenses = expenses.filter(e => e.date.startsWith(monthStr));
    const totalExpenses = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = Number((totalProfit - totalExpenses - totalDamages - stocktakeShortage + stocktakeSurplus).toFixed(2));

    return { totalSales, totalPurchases, netSales, netPurchases, totalSalesReturns, totalPurchaseReturns, totalDamages, stocktakeShortage, stocktakeSurplus, totalProfit, totalExpenses, netProfit, salesCount: monthSales.length, returnCount: monthSalesReturns.length, totalPointsDiscount };
  };

  const dailyStats = calculateDailyStats(selectedDate);
  const monthlyStats = calculateMonthlyStats(selectedMonth);

  const displayShifts = shifts.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">التقارير والإحصائيات</h2>
          <p className="text-slate-500 mt-1">عرض وتحليل المبيعات، المشتريات، الأرباح، وتقفيل الورديات</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors">
            <Printer className="w-4 h-4" />
            طباعة
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200 print:hidden">
        <button
          onClick={() => setReportType('daily')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${reportType === 'daily' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Calendar className="w-4 h-4" /> تقرير يومي
        </button>
        <button
          onClick={() => setReportType('monthly')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${reportType === 'monthly' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <BarChart3 className="w-4 h-4" /> تقرير شهري
        </button>
        <button
          onClick={() => setReportType('shifts')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${reportType === 'shifts' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Clock className="w-4 h-4" /> تقفيل الورديات (الكاشير)
        </button>
      </div>

      {reportType === 'daily' && (
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
            <label className="font-medium text-slate-700">تاريخ التقرير:</label>
            <input 
              type="date" 
              value={selectedDate} 
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
            />
          </div>

          <div className="print-header hidden print:block text-center mb-8">
            <h1 className="text-2xl font-bold">تقرير المبيعات والمشتريات اليومي</h1>
            <p className="text-lg">تاريخ التقرير: {selectedDate}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{dailyStats.salesCount} فاتورة</span>
              </div>
              <p className="text-slate-500 font-medium mb-1">إجمالي المبيعات (قبل المرتجعات)</p>
              <h3 className="text-2xl font-black text-slate-900">{dailyStats.totalSales.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{dailyStats.returnCount} مرتجع</span>
              </div>
              <p className="text-slate-500 font-medium mb-1">مرتجعات المبيعات</p>
              <h3 className="text-2xl font-black text-red-600">{dailyStats.totalSalesReturns.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-500 font-medium mb-1">صافي المشتريات (بعد المرتجعات)</p>
              <h3 className="text-2xl font-black text-slate-900">{dailyStats.netPurchases.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
            {monthlyStats.totalPointsDiscount > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-violet-100 text-violet-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-500 font-medium mb-1">خصومات نقاط الولاء المستبدلة</p>
              <h3 className="text-2xl font-black text-violet-600">{monthlyStats.totalPointsDiscount.toLocaleString()} ج.م</h3>
            </div>
            )}
              <p className="text-slate-500 font-medium mb-1">المصروفات العامة</p>
              <h3 className="text-2xl font-black text-orange-600">{monthlyStats.totalExpenses.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center opacity-60">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-500 font-medium mb-1">إجمالي الأرباح (قبل المصروفات)</p>
              <h3 className="text-2xl font-black text-emerald-600/70">{monthlyStats.totalProfit.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-500 font-medium mb-1">خسائر التوالف والصلاحية</p>
              <h3 className="text-2xl font-black text-red-600">{monthlyStats.totalDamages.toLocaleString()} ج.م</h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
              <p className="text-slate-500 font-medium mb-1">تسويات الجرد (زيادة / نقص)</p>
              <h3 className="text-xl font-black" dir="ltr">
                <span className="text-emerald-600">+{monthlyStats.stocktakeSurplus}</span> / <span className="text-red-600">-{monthlyStats.stocktakeShortage}</span>
              </h3>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-primary-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <DollarSign className="w-24 h-24 text-primary-600" />
              </div>
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="w-12 h-12 bg-primary-100 text-primary-600 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
              <div className="relative z-10">
                <p className="text-slate-600 font-bold mb-1">صافي الربح الفعلي</p>
                <h3 className="text-3xl font-black text-primary-700">{monthlyStats.netProfit.toLocaleString()} <span className="text-lg">ج.م</span></h3>
              </div>
            </div>
          </div>
        </div>
      )}

      {reportType === 'shifts' && (
        <div className="space-y-6">
          <div className="print-header hidden print:block text-center mb-8">
            <h1 className="text-2xl font-bold">تقرير تقفيل الورديات</h1>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 font-medium">الموظف (الكاشير)</th>
                    <th className="px-6 py-4 font-medium">وقت البدء</th>
                    <th className="px-6 py-4 font-medium">وقت الإنهاء</th>
                    <th className="px-6 py-4 font-medium">الرصيد الافتتاحي</th>
                    <th className="px-6 py-4 font-medium">إجمالي المبيعات (نقدية)</th>
                    <th className="px-6 py-4 font-medium">الرصيد الفعلي</th>
                    <th className="px-6 py-4 font-medium">العجز / الزيادة</th>
                    <th className="px-6 py-4 font-medium">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayShifts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-slate-500">لا توجد ورديات مسجلة</td>
                    </tr>
                  ) : (
                    displayShifts.map(shift => {
                      const user = users.find(u => u.id === shift.userId);
                      const salesInShift = sales.filter(s => s.userId === shift.userId && s.paymentMethod === 'cash' && s.date >= shift.startTime && (!shift.endTime || s.date <= shift.endTime));
                      const cashSalesTotal = salesInShift.reduce((sum, s) => sum + s.paidAmount, 0);
                      const isClosed = shift.status === 'closed';

                      return (
                        <tr key={shift.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-900">{user?.name || 'مستخدم محذوف'}</td>
                          <td className="px-6 py-4 text-slate-600">{new Date(shift.startTime).toLocaleString('ar-EG')}</td>
                          <td className="px-6 py-4 text-slate-600">{shift.endTime ? new Date(shift.endTime).toLocaleString('ar-EG') : '---'}</td>
                          <td className="px-6 py-4 font-medium">{shift.initialCash.toLocaleString()} ج.م</td>
                          <td className="px-6 py-4 font-bold text-primary-600">{cashSalesTotal.toLocaleString()} ج.م</td>
                          <td className="px-6 py-4">{isClosed ? `${shift.actualCash?.toLocaleString()} ج.م` : '---'}</td>
                          <td className="px-6 py-4">
                            {isClosed ? (
                              <span className={`font-bold ${shift.difference! < 0 ? 'text-red-600' : shift.difference! > 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                                {shift.difference! < 0 ? 'عجز ' : shift.difference! > 0 ? 'زيادة ' : 'مضبوط '}
                                {Math.abs(shift.difference!).toLocaleString()} ج.م
                              </span>
                            ) : '---'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-1 rounded text-xs font-bold ${isClosed ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
                              {isClosed ? 'مقفلة' : 'مفتوحة'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
