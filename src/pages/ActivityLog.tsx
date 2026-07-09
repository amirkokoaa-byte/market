import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { ShieldAlert, Search, Filter, CalendarDays, Clock, User } from 'lucide-react';

export const ActivityLogPage = () => {
  const { activityLogs, users } = useDatabase();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('');
  
  const getUserName = (id: string) => {
    const user = users.find(u => u.id === id);
    return user ? user.name : 'مستخدم غير معروف';
  };

  const getUserRole = (id: string) => {
    const user = users.find(u => u.id === id);
    return user ? user.role : '';
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'مدير النظام';
      case 'manager': return 'مدير فرع';
      case 'supervisor': return 'مشرف';
      case 'employee': return 'موظف';
      default: return 'غير محدد';
    }
  };

  const filteredLogs = activityLogs.filter(log => {
    const matchesSearch = log.details.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          getUserName(log.userId).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = filterAction ? log.action === filterAction : true;
    return matchesSearch && matchesAction;
  });

  const uniqueActions = Array.from(new Set(activityLogs.map(log => log.action)));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">سجل نشاط النظام</h2>
          <p className="text-slate-500 mt-1">مراقبة وتسجيل كافة حركات المستخدمين داخل النظام</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث في السجل أو باسم المستخدم..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div className="relative">
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="">جميع الحركات</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            <ShieldAlert className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            لا توجد حركات مسجلة أو مطابقة للبحث
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-sm">
                  <th className="font-semibold py-4 px-6">المستخدم</th>
                  <th className="font-semibold py-4 px-6">الحركة</th>
                  <th className="font-semibold py-4 px-6">التفاصيل</th>
                  <th className="font-semibold py-4 px-6">التاريخ والوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(log => {
                  const date = new Date(log.timestamp);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
                            {getUserName(log.userId).charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{getUserName(log.userId)}</div>
                            <div className="text-xs text-slate-500">{getRoleLabel(getUserRole(log.userId))}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-full">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm text-slate-600 whitespace-normal min-w-[200px]">{log.details}</p>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-sm text-slate-600 space-y-1 text-left" dir="ltr">
                          <div className="flex items-center gap-1.5 justify-end">
                            <span>{date.toLocaleDateString('en-GB')}</span>
                            <CalendarDays className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="flex items-center gap-1.5 justify-end text-xs text-slate-500">
                            <span>{date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
