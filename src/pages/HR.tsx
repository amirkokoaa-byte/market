import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { Users, Clock, FileText, AlertCircle, Calendar, Plus, Printer, Shield, Save, Camera, Check, X, CreditCard, Banknote } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { User, AttendanceRecord, SalaryDeduction, SalaryBonus, Role } from '../types';

export const HR = () => {
  const { users, currentUser, attendanceRecords, salaryDeductions, salaryBonuses, addAttendanceRecord, updateAttendanceRecord, addSalaryDeduction, addSalaryBonus, updateUser, addUser } = useDatabase();
  
  const [activeTab, setActiveTab] = useState<'employees' | 'attendance' | 'deductions' | 'payroll'>('employees');
  const today = new Date().toISOString().split('T')[0];

  // =====================
  // 1. Employees Logic
  // =====================
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<User | null>(null);
  
  const [empForm, setEmpForm] = useState<Partial<User>>({
    name: '', username: '', role: 'employee', baseSalary: 0, nationalId: '', hireDate: today, password: ''
  });

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEmployee) {
      updateUser(editingEmployee.id, empForm);
      setEditingEmployee(null);
    } else {
      addUser({
        id: uuidv4(),
        name: empForm.name || '',
        username: empForm.username || '',
        password: empForm.password || '1234',
        role: empForm.role as Role,
        baseSalary: Number(empForm.baseSalary),
        nationalId: empForm.nationalId,
        hireDate: empForm.hireDate,
        createdAt: new Date().toISOString()
      });
      setShowAddEmployee(false);
    }
    setEmpForm({ name: '', username: '', role: 'employee', baseSalary: 0, nationalId: '', hireDate: today, password: '' });
  };

  // =====================
  // 2. Attendance Logic
  // =====================
  const [attendanceForm, setAttendanceForm] = useState({ userId: '', status: 'present' });
  const handleRecordAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendanceForm.userId) return;
    const existing = attendanceRecords.find(a => a.userId === attendanceForm.userId && a.date === today);
    if (existing) return alert('تم تسجيل حضور/حالة لهذا الموظف اليوم مسبقاً');
    
    addAttendanceRecord({
      id: uuidv4(),
      userId: attendanceForm.userId,
      date: today,
      status: attendanceForm.status as any,
      checkIn: ['present', 'late'].includes(attendanceForm.status) ? new Date().toISOString() : undefined
    });
    setAttendanceForm({ userId: '', status: 'present' });
  };

  // =====================
  // 3. Deductions & Advances
  // =====================
  const [transactionType, setTransactionType] = useState<'deduction' | 'bonus'>('deduction');
  const [deductionForm, setDeductionForm] = useState({ userId: '', amount: '', reason: '', type: 'other' });
  const [bonusForm, setBonusForm] = useState({ userId: '', amount: '', reason: '' });

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (transactionType === 'deduction') {
      if (!deductionForm.userId || !deductionForm.amount) return;
      addSalaryDeduction({
        id: uuidv4(),
        userId: deductionForm.userId,
        amount: Number(deductionForm.amount),
        reason: deductionForm.reason,
        date: new Date().toISOString(),
        type: deductionForm.type as any
      });
      setDeductionForm({ userId: '', amount: '', reason: '', type: 'other' });
    } else {
      if (!bonusForm.userId || !bonusForm.amount) return;
      addSalaryBonus({
        id: uuidv4(),
        userId: bonusForm.userId,
        amount: Number(bonusForm.amount),
        reason: bonusForm.reason,
        date: new Date().toISOString()
      });
      setBonusForm({ userId: '', amount: '', reason: '' });
    }
  };

  // =====================
  // 4. Payroll Logic
  // =====================
  const calculatePayroll = (userId: string, monthPrefix: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return null;

    const base = user.baseSalary || 0;
    const userDeductions = salaryDeductions.filter(d => d.userId === userId && d.date.startsWith(monthPrefix));
    const totalDeductions = userDeductions.reduce((sum, d) => sum + d.amount, 0);

    const userBonuses = salaryBonuses.filter(b => b.userId === userId && b.date.startsWith(monthPrefix));
    const totalBonuses = userBonuses.reduce((sum, b) => sum + b.amount, 0);

    const monthAttendance = attendanceRecords.filter(a => a.userId === userId && a.date.startsWith(monthPrefix));
    const absents = monthAttendance.filter(a => a.status === 'absent').length;
    const absenceValue = absents * (base / 30);

    const net = base + totalBonuses - totalDeductions - absenceValue;

    return {
      base, deductions: totalDeductions, bonuses: totalBonuses, absents, absenceValue, net,
      details: { deductions: userDeductions, bonuses: userBonuses }
    };
  };

  const printPayslip = (userId: string) => {
    const month = new Date().toISOString().slice(0, 7);
    const user = users.find(u => u.id === userId);
    const data = calculatePayroll(userId, month);
    if (!user || !data) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html dir="rtl">
          <head>
            <title>قسيمة راتب - ${user.name}</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #0f172a; }
              .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
              th, td { padding: 12px; text-align: right; border-bottom: 1px solid #e2e8f0; }
              th { background: #f8fafc; }
              .total { text-align: left; font-size: 24px; font-weight: bold; border-top: 2px solid #0f172a; padding-top: 20px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>قسيمة راتب (Payslip)</h1>
              <p>شهر: ${month}</p>
            </div>
            <p><strong>الاسم:</strong> ${user.name}</p>
            <p><strong>الوظيفة:</strong> ${user.role}</p>
            <table>
              <tr><th>البيان</th><th>المبلغ</th></tr>
              <tr><td>الراتب الأساسي</td><td>${data.base.toLocaleString()} ج.م</td></tr>
              <tr><td>المكافآت والبدلات</td><td style="color: green;">+ ${data.bonuses.toLocaleString()} ج.م</td></tr>
              <tr><td>خصومات وسلف وعجز</td><td style="color: red;">- ${data.deductions.toLocaleString()} ج.م</td></tr>
              <tr><td>غياب (${data.absents} يوم)</td><td style="color: red;">- ${Math.round(data.absenceValue).toLocaleString()} ج.م</td></tr>
            </table>
            <div class="total">صافي الراتب: ${Math.round(data.net).toLocaleString()} ج.م</div>
            <div style="margin-top: 50px; display: flex; justify-content: space-between;">
              <span>توقيع الموظف: ......................</span>
              <span>المدير: ......................</span>
            </div>
            <script>window.print();</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">إدارة الموارد البشرية</h2>
          <p className="text-slate-500 mt-1">إدارة شؤون العاملين، الحضور، الرواتب والجزاءات</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 p-1 bg-white border border-slate-200 rounded-xl w-fit shadow-sm">
        {[
          { id: 'employees', icon: Users, label: 'ملفات العاملين' },
          { id: 'attendance', icon: Clock, label: 'الحضور والانصراف' },
          { id: 'deductions', icon: AlertCircle, label: 'السلف والخصومات' },
          { id: 'payroll', icon: Banknote, label: 'مسير الرواتب' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              activeTab === tab.id ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'employees' && (
        <div className="space-y-6">
          {(showAddEmployee || editingEmployee) ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl">
              <h3 className="text-lg font-bold mb-6">{editingEmployee ? 'تعديل بيانات موظف' : 'إضافة موظف جديد'}</h3>
              <form onSubmit={handleSaveEmployee} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium mb-1">الاسم الرباعي</label><input required value={empForm.name} onChange={e => setEmpForm({...empForm, name: e.target.value})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>
                <div><label className="block text-sm font-medium mb-1">الرقم القومي</label><input value={empForm.nationalId} onChange={e => setEmpForm({...empForm, nationalId: e.target.value})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>
                <div><label className="block text-sm font-medium mb-1">اسم المستخدم (للدخول)</label><input required value={empForm.username} onChange={e => setEmpForm({...empForm, username: e.target.value})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>
                {!editingEmployee && <div><label className="block text-sm font-medium mb-1">كلمة المرور</label><input required type="password" value={empForm.password} onChange={e => setEmpForm({...empForm, password: e.target.value})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>}
                <div>
                  <label className="block text-sm font-medium mb-1">الوظيفة / الصلاحية</label>
                  <select value={empForm.role} onChange={e => setEmpForm({...empForm, role: e.target.value as Role})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400">
                    <option value="employee">كاشير (Employee)</option>
                    <option value="supervisor">مشرف صالة (Supervisor)</option>
                    <option value="manager">مدير فرع (Manager)</option>
                    <option value="hr">موارد بشرية (HR)</option>
                    <option value="admin">مدير نظام (Admin)</option>
                  </select>
                </div>
                <div><label className="block text-sm font-medium mb-1">الراتب الأساسي</label><input type="number" required value={empForm.baseSalary} onChange={e => setEmpForm({...empForm, baseSalary: Number(e.target.value)})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>
                <div><label className="block text-sm font-medium mb-1">تاريخ التعيين</label><input type="date" value={empForm.hireDate} onChange={e => setEmpForm({...empForm, hireDate: e.target.value})} className="w-full bg-slate-50 border rounded-xl py-2 px-4 outline-none focus:border-slate-400" /></div>
                
                <div className="md:col-span-2 flex gap-3 mt-4">
                  <button type="submit" className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800">حفظ البيانات</button>
                  <button type="button" onClick={() => {setShowAddEmployee(false); setEditingEmployee(null);}} className="px-6 py-2 bg-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-300">إلغاء</button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-lg">قائمة العاملين</h3>
                <button onClick={() => {setEmpForm({ name: '', username: '', role: 'employee', baseSalary: 0, nationalId: '', hireDate: today, password: '' }); setShowAddEmployee(true);}} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg font-medium text-sm">
                  <Plus className="w-4 h-4" /> إضافة موظف
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                {users.map(u => (
                  <div key={u.id} className="border border-slate-200 p-4 rounded-xl flex gap-4 bg-slate-50">
                    <div className="w-12 h-12 bg-slate-200 rounded-full flex items-center justify-center text-slate-500 font-bold text-xl shrink-0">
                      {u.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-900">{u.name}</h4>
                      <p className="text-xs text-slate-500 mb-2">{u.role} | تعيين: {u.hireDate || '—'}</p>
                      <div className="text-sm space-y-1 text-slate-700">
                        <p>الراتب: {u.baseSalary?.toLocaleString() || 0} ج.م</p>
                        <p>الرقم القومي: {u.nationalId || '—'}</p>
                      </div>
                      <button onClick={() => {setEditingEmployee(u); setEmpForm(u);}} className="mt-3 text-sm text-primary-600 font-medium hover:underline">
                        تعديل الملف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold mb-4">تسجيل حالة يومية</h3>
            <form onSubmit={handleRecordAttendance} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">الموظف</label>
                <select required value={attendanceForm.userId} onChange={e => setAttendanceForm({...attendanceForm, userId: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50">
                  <option value="">-- اختر --</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm mb-1">الحالة</label>
                <select value={attendanceForm.status} onChange={e => setAttendanceForm({...attendanceForm, status: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50">
                  <option value="present">حاضر (في الموعد)</option>
                  <option value="late">تأخير</option>
                  <option value="absent">غياب بدون إذن</option>
                  <option value="excused">إذن انصراف/تأخير</option>
                  <option value="sick_leave">إجازة مرضية</option>
                  <option value="annual_leave">إجازة اعتيادية (رصيد)</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white py-2 rounded-lg font-bold">تسجيل</button>
            </form>
          </div>
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100"><h3 className="font-bold">سجل اليوم ({new Date().toLocaleDateString('ar-EG')})</h3></div>
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr><th className="p-4">الموظف</th><th className="p-4">الحالة</th><th className="p-4">الحضور</th><th className="p-4">الانصراف</th></tr>
              </thead>
              <tbody>
                {attendanceRecords.filter(a => a.date === today).map(rec => (
                  <tr key={rec.id} className="border-b border-slate-50">
                    <td className="p-4 font-medium">{users.find(u => u.id === rec.userId)?.name}</td>
                    <td className="p-4">
                      {rec.status === 'present' && <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs font-bold">حاضر</span>}
                      {rec.status === 'late' && <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold">تأخير</span>}
                      {rec.status === 'absent' && <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">غياب</span>}
                      {['excused', 'sick_leave', 'annual_leave'].includes(rec.status) && <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">إجازة/إذن</span>}
                    </td>
                    <td className="p-4" dir="ltr">{rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : '—'}</td>
                    <td className="p-4">
                      {rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : (
                        ['present', 'late'].includes(rec.status) && 
                        <button onClick={() => updateAttendanceRecord(rec.id, { checkOut: new Date().toISOString() })} className="text-xs bg-slate-100 px-2 py-1 rounded font-medium hover:bg-slate-200">تسجيل انصراف</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'deductions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex gap-2 mb-6">
              <button onClick={() => setTransactionType('deduction')} className={`flex-1 py-2 rounded-lg text-sm font-bold ${transactionType === 'deduction' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>جزاء / خصم</button>
              <button onClick={() => setTransactionType('bonus')} className={`flex-1 py-2 rounded-lg text-sm font-bold ${transactionType === 'bonus' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>سلفة / مكافأة</button>
            </div>
            
            <form onSubmit={handleSaveTransaction} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">الموظف</label>
                <select required value={transactionType === 'deduction' ? deductionForm.userId : bonusForm.userId} onChange={e => transactionType === 'deduction' ? setDeductionForm({...deductionForm, userId: e.target.value}) : setBonusForm({...bonusForm, userId: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50">
                  <option value="">-- اختر --</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              
              {transactionType === 'deduction' && (
                <div>
                  <label className="block text-sm mb-1">النوع</label>
                  <select value={deductionForm.type} onChange={e => setDeductionForm({...deductionForm, type: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50">
                    <option value="other">جزاء إداري</option>
                    <option value="shortage">عجز كاشير/نقدية</option>
                    <option value="absence">خصم غياب إضافي</option>
                    <option value="advance">استرداد سلفة</option>
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm mb-1">المبلغ (ج.م)</label>
                <input required type="number" value={transactionType === 'deduction' ? deductionForm.amount : bonusForm.amount} onChange={e => transactionType === 'deduction' ? setDeductionForm({...deductionForm, amount: e.target.value}) : setBonusForm({...bonusForm, amount: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50" />
              </div>
              <div>
                <label className="block text-sm mb-1">السبب / التفاصيل</label>
                <input required value={transactionType === 'deduction' ? deductionForm.reason : bonusForm.reason} onChange={e => transactionType === 'deduction' ? setDeductionForm({...deductionForm, reason: e.target.value}) : setBonusForm({...bonusForm, reason: e.target.value})} className="w-full border rounded-lg p-2 bg-slate-50" />
              </div>
              <button type="submit" className={`w-full py-2 rounded-lg font-bold text-white ${transactionType === 'deduction' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>حفظ الحركة</button>
            </form>
          </div>
          
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-red-50"><h3 className="font-bold text-red-900">سجل الخصومات (الشهر الحالي)</h3></div>
              <table className="w-full text-right text-sm">
                <tbody>
                  {salaryDeductions.filter(d => d.date.startsWith(new Date().toISOString().slice(0, 7))).map(d => (
                    <tr key={d.id} className="border-b border-slate-100">
                      <td className="p-3">{users.find(u => u.id === d.userId)?.name}</td>
                      <td className="p-3 text-red-600 font-bold">{d.amount} ج.م</td>
                      <td className="p-3 text-slate-500">{d.reason}</td>
                      <td className="p-3 text-slate-400 text-xs" dir="ltr">{new Date(d.date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-emerald-50"><h3 className="font-bold text-emerald-900">سجل السلف والمكافآت (الشهر الحالي)</h3></div>
              <table className="w-full text-right text-sm">
                <tbody>
                  {salaryBonuses.filter(b => b.date.startsWith(new Date().toISOString().slice(0, 7))).map(b => (
                    <tr key={b.id} className="border-b border-slate-100">
                      <td className="p-3">{users.find(u => u.id === b.userId)?.name}</td>
                      <td className="p-3 text-emerald-600 font-bold">{b.amount} ج.م</td>
                      <td className="p-3 text-slate-500">{b.reason}</td>
                      <td className="p-3 text-slate-400 text-xs" dir="ltr">{new Date(b.date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'payroll' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-900 text-lg">مسير الرواتب - شهر ({new Date().toISOString().slice(0, 7)})</h3>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
             {users.map(user => {
               const data = calculatePayroll(user.id, new Date().toISOString().slice(0, 7));
               if (!data) return null;
               
               return (
                 <div key={user.id} className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-2 h-full bg-slate-900"></div>
                    <div className="flex justify-between items-start mb-4 pr-3">
                      <div>
                        <h4 className="font-bold text-slate-900">{user.name}</h4>
                        <p className="text-xs text-slate-500">{user.role}</p>
                      </div>
                      <button onClick={() => printPayslip(user.id)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-600" title="طباعة القسيمة"><Printer className="w-4 h-4" /></button>
                    </div>
                    
                    <div className="space-y-2 text-sm mb-6 pr-3">
                      <div className="flex justify-between"><span className="text-slate-500">الأساسي:</span><span className="font-medium">{data.base.toLocaleString()} ج.م</span></div>
                      {data.bonuses > 0 && <div className="flex justify-between text-emerald-600"><span>إضافات (سلف/مكافآت):</span><span>+ {data.bonuses.toLocaleString()} ج.م</span></div>}
                      {data.deductions > 0 && <div className="flex justify-between text-red-600"><span>خصومات وجزاءات:</span><span>- {data.deductions.toLocaleString()} ج.م</span></div>}
                      {data.absents > 0 && <div className="flex justify-between text-red-600"><span>غياب ({data.absents} يوم):</span><span>- {Math.round(data.absenceValue).toLocaleString()} ج.م</span></div>}
                    </div>
                    
                    <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-center pr-3">
                      <span className="font-bold text-slate-900">صافي الاستحقاق:</span>
                      <span className="font-black text-xl text-slate-900">{Math.round(data.net).toLocaleString()} ج.م</span>
                    </div>
                 </div>
               );
             })}
           </div>
        </div>
      )}
    </div>
  );
};
