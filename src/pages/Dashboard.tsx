import React, { useMemo } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Package, TrendingUp, Users, DollarSign, AlertCircle, ShoppingBag, BarChart2 } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar,
  PieChart, Pie, Cell, Legend
} from 'recharts';

export const Dashboard = () => {
  const { products, sales, customers, categories } = useDatabase();

  const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
  const totalItemsSold = sales.reduce((sum, sale) => sum + sale.items.reduce((s, item) => s + item.quantity, 0), 0);
  
  const stats = [
    {
      label: 'إجمالي المبيعات',
      value: `${totalRevenue.toLocaleString()} ج.م`,
      icon: DollarSign,
      trend: 'أرباح',
      trendColor: 'text-emerald-500 bg-emerald-50',
    },
    {
      label: 'المنتجات المباعة',
      value: totalItemsSold.toLocaleString(),
      icon: TrendingUp,
      trend: 'حركة البيع',
      trendColor: 'text-blue-500 bg-blue-50',
    },
    {
      label: 'إجمالي المنتجات',
      value: products.length.toLocaleString(),
      icon: Package,
      trend: 'المخزون',
      trendColor: 'text-indigo-500 bg-indigo-50',
    },
    {
      label: 'العملاء المسجلين',
      value: customers.length.toLocaleString(),
      icon: Users,
      trend: 'العملاء',
      trendColor: 'text-amber-500 bg-amber-50',
    },
  ];

  // 1. Sales over last 30 days
  const salesByDay = useMemo(() => {
    const data = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const daySales = sales.filter(s => s.date.startsWith(dateStr));
      const total = daySales.reduce((sum, s) => sum + s.total, 0);
      data.push({ name: `${d.getDate()}/${d.getMonth()+1}`, total });
    }
    return data;
  }, [sales]);

  // 2. Peak Hours
  const salesByHour = useMemo(() => {
    const hours = Array.from({ length: 24 }).map((_, i) => ({ name: `${i}:00`, sales: 0 }));
    sales.forEach(s => {
      const hour = new Date(s.date).getHours();
      hours[hour].sales += s.total;
    });
    // Filter out hours with 0 sales if we want, but keeping all is fine for a bar chart
    return hours;
  }, [sales]);

  // Calculations for quick stats
  const { topProducts, stagnantProducts, topCategories } = useMemo(() => {
    const productSales: Record<string, number> = {};
    const categoryProfits: Record<string, number> = {};

    sales.forEach(sale => {
      sale.items.forEach(item => {
        productSales[item.productId] = (productSales[item.productId] || 0) + item.quantity;
        
        const p = products.find(product => product.id === item.productId);
        if (p) {
          const profit = (item.unitPrice - item.unitCost) * item.quantity;
          categoryProfits[p.categoryId] = (categoryProfits[p.categoryId] || 0) + profit;
        }
      });
    });

    const topProducts = Object.entries(productSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, qty]) => {
        const p = products.find(product => product.id === id);
        return { name: p?.name || 'غير معروف', quantity: qty, id };
      });

    const stagnantProducts = products
      .filter(p => !productSales[p.id])
      .slice(0, 5);

    const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
    const topCategories = Object.entries(categoryProfits)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, profit], index) => {
        const c = categories.find(cat => cat.id === id);
        return { name: c?.name || 'غير معروف', profit, color: COLORS[index % COLORS.length] };
      });

    return { topProducts, stagnantProducts, topCategories };
  }, [sales, products, categories]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">لوحة القيادة التفاعلية</h2>
        <p className="text-slate-500 mt-1">نظرة تحليلية شاملة لأداء السوبر ماركت</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-700">
                <stat.icon className="w-6 h-6" />
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${stat.trendColor}`}>
                {stat.trend}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-medium text-slate-500">{stat.label}</h3>
              <p className="text-2xl font-black text-slate-900 mt-1">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-500" />
            المبيعات خلال 30 يوماً
          </h3>
          <div className="h-[300px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '4px' }}
                />
                <Area type="monotone" dataKey="total" name="المبيعات (ج.م)" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-indigo-500" />
            أوقات الذروة (حسب الساعات)
          </h3>
          <div className="h-[300px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByHour} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
                <RechartsTooltip 
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="sales" name="المبيعات (ج.م)" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Top Products */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-500" />
            أكثر 5 منتجات مبيعاً
          </h3>
          <div className="space-y-4">
            {topProducts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">لا توجد بيانات</p>
            ) : (
              topProducts.map((p, i) => (
                <div key={p.id} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </div>
                    <span className="font-bold text-slate-800 text-sm">{p.name}</span>
                  </div>
                  <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">{p.quantity} وحدة</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Stagnant Products */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            منتجات راكدة (لم تُباع)
          </h3>
          <div className="space-y-4">
            {stagnantProducts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">لا توجد منتجات راكدة</p>
            ) : (
              stagnantProducts.map((p) => (
                <div key={p.id} className="flex justify-between items-center bg-red-50/50 p-3 rounded-xl border border-red-100">
                  <span className="font-medium text-slate-800 text-sm truncate pr-2">{p.name}</span>
                  <span className="text-xs font-bold text-red-600 whitespace-nowrap">مخزون: {p.stock}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Categories */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-500" />
            الأقسام الأكثر ربحاً
          </h3>
          <div className="h-[200px] w-full" dir="ltr">
            {topCategories.length === 0 ? (
               <p className="text-sm text-slate-500 text-center py-10" dir="rtl">لا توجد بيانات</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topCategories}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="profit"
                  >
                    {topCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: number) => [`${value.toLocaleString()} ج.م`, 'الربح']} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            {topCategories.map((cat, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }}></span>
                {cat.name}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
