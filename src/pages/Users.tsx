import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Plus, Search, Trash2, ShieldCheck, UserCog, Edit, Settings } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { User, Role } from '../types';
import { navItems } from '../components/Sidebar';

export const Users = () => {
  const { users, currentUser, addUser, deleteUser, updateUser } = useDatabase();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permissionsUser, setPermissionsUser] = useState<User | null>(null);
  const [allowedPaths, setAllowedPaths] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    role: 'employee' as Role
  });

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const roleLabels: Record<Role, string> = {
    admin: 'أدمن',
    manager: 'مدير',
    supervisor: 'مشرف',
    employee: 'موظف',
    hr: 'موارد بشرية',
    delivery: 'عامل توصيل'
  };

  const roleColors: Record<Role, string> = {
    admin: 'bg-purple-100 text-purple-700',
    manager: 'bg-blue-100 text-blue-700',
    supervisor: 'bg-amber-100 text-amber-700',
    employee: 'bg-emerald-100 text-emerald-700',
    hr: 'bg-pink-100 text-pink-700',
    delivery: 'bg-orange-100 text-orange-700'
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (users.some(u => u.username === formData.username)) {
      alert('اسم المستخدم موجود مسبقاً');
      return;
    }

    const newUser: User = {
      id: uuidv4(),
      name: formData.name,
      username: formData.username,
      password: formData.password,
      role: formData.role,
      createdAt: new Date().toISOString(),
    };
    
    addUser(newUser);
    setIsAdding(false);
    setFormData({ name: '', username: '', password: '', role: 'employee' });
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <ShieldCheck className="w-16 h-16 text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-slate-700">صلاحيات غير كافية</h2>
        <p className="mt-2">هذه الصفحة مخصصة لمدير النظام فقط</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إدارة المستخدمين</h2>
          <p className="text-slate-500 mt-1">إضافة المستخدمين وتحديد صلاحياتهم</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>إضافة مستخدم جديد</span>
        </button>
      </div>

      
      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-4">تعديل بيانات المستخدم</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
                <input type="text" value={editingUser.name} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">كلمة المرور (اتركه فارغاً لعدم التغيير)</label>
                <input type="password" value={editingUser.password || ''} onChange={e => setEditingUser({...editingUser, password: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 outline-none" dir="ltr" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setEditingUser(null)} className="px-4 py-2 text-slate-600 bg-slate-100 rounded-lg">إلغاء</button>
              <button onClick={() => {
                updateUser(editingUser.id, { name: editingUser.name, password: editingUser.password });
                setEditingUser(null);
              }} className="px-4 py-2 bg-primary-600 text-white rounded-lg">حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Modal */}
      {permissionsUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 max-h-[80vh] flex flex-col">
            <h3 className="text-lg font-bold text-slate-900 mb-4">صلاحيات المستخدم: {permissionsUser.name}</h3>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4">
              {navItems.map(item => (
                <label key={item.path} className="flex items-center gap-3 p-3 border border-slate-100 rounded-lg cursor-pointer hover:bg-slate-50">
                  <input 
                    type="checkbox" 
                    checked={allowedPaths.includes(item.path)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAllowedPaths([...allowedPaths, item.path]);
                      } else {
                        setAllowedPaths(allowedPaths.filter(p => p !== item.path));
                      }
                    }}
                    className="w-5 h-5 text-primary-600 rounded border-slate-300"
                  />
                  <span className="font-medium text-slate-700">{item.label}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
              <button onClick={() => setPermissionsUser(null)} className="px-4 py-2 text-slate-600 bg-slate-100 rounded-lg">إلغاء</button>
              <button onClick={() => {
                updateUser(permissionsUser.id, { allowedPaths });
                setPermissionsUser(null);
              }} className="px-4 py-2 bg-primary-600 text-white rounded-lg">حفظ الصلاحيات</button>
            </div>
          </div>
        </div>
      )}

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 mb-4">بيانات المستخدم الجديد</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">اسم المستخدم</label>
                <input required type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">كلمة المرور</label>
                <input required type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" dir="ltr" style={{ textAlign: 'right' }} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">الصلاحية</label>
                <select required value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as Role})} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all">
                  <option value="employee">موظف (المبيعات والعملاء فقط)</option>
                  <option value="supervisor">مشرف (لوحة القيادة والمخزون والمبيعات)</option>
                  <option value="manager">مدير (إدارة كاملة ماعدا المستخدمين)</option>
                  <option value="hr">موارد بشرية (HR)</option>
                  <option value="admin">أدمن (وصول كامل)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg font-medium transition-colors">حفظ المستخدم</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث بالاسم أو اسم المستخدم..."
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
                <th className="px-6 py-4 font-medium">الاسم الكامل</th>
                <th className="px-6 py-4 font-medium">اسم المستخدم</th>
                <th className="px-6 py-4 font-medium">الصلاحية</th>
                <th className="px-6 py-4 font-medium">تاريخ الإضافة</th>
                <th className="px-6 py-4 font-medium text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    لا يوجد مستخدمين
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                          <UserCog className="w-4 h-4" />
                        </div>
                        <span className="font-medium text-slate-900">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-left w-32" dir="ltr">{user.username}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${roleColors[user.role]}`}>
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {new Date(user.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        {user.id !== currentUser?.id && (
                          <button 
                            onClick={() => {
                              if(window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
                                deleteUser(user.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
