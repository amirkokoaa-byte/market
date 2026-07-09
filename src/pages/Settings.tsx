import React, { useState } from 'react';
import { useDatabase } from '../store/DatabaseContext';
import { useNavigate } from 'react-router-dom';
import { Lock, Settings as SettingsIcon, Save, Download } from 'lucide-react';

export const Settings = () => {
  const { config, updateConfig, currentUser } = useDatabase();
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');

  const [appName, setAppName] = useState(config.appName);
  const [newPassword, setNewPassword] = useState('');
  
  // Hardware settings
  const [printerEnabled, setPrinterEnabled] = useState(config.hardware?.printerEnabled ?? true);
  const [cashDrawerEnabled, setCashDrawerEnabled] = useState(config.hardware?.cashDrawerEnabled ?? true);
  const [scaleBarcodePrefix, setScaleBarcodePrefix] = useState(config.hardware?.scaleBarcodePrefix ?? '20');
  
  // Loyalty settings
  const [loyaltyActive, setLoyaltyActive] = useState(config.loyaltySystem?.active ?? true);
  const [pointsEarnRate, setPointsEarnRate] = useState(config.loyaltySystem?.pointsEarnRate ?? 100);
  const [pointsValue, setPointsValue] = useState(config.loyaltySystem?.pointsValue ?? 1);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === (config.settingsPassword || '0000')) {
      setIsUnlocked(true);
      setError('');
    } else {
      setError('كلمة المرور غير صحيحة');
    }
  };

  const handleSaveConfig = () => {
    if (appName.trim()) {
      updateConfig({ 
        appName,
        hardware: {
          printerEnabled,
          cashDrawerEnabled,
          scaleBarcodePrefix
        },
        loyaltySystem: {
          active: loyaltyActive,
          pointsEarnRate: Math.max(1, pointsEarnRate),
          pointsValue: Math.max(0.1, pointsValue)
        }
      });
      alert('تم حفظ الإعدادات بنجاح');
    } else {
      alert('الرجاء إدخال اسم البرنامج');
    }
  };

  const handleSavePassword = () => {
    if (newPassword.trim()) {
      updateConfig({ settingsPassword: newPassword });
      setNewPassword('');
      alert('تم تغيير كلمة مرور الإعدادات بنجاح');
    } else {
      alert('الرجاء إدخال كلمة مرور صالحة');
    }
  };

  const handleBackup = () => {
    // Generate a full backup of all localStorage items starting with 'sm_'
    const backupData: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sm_')) {
        backupData[key] = localStorage.getItem(key) || '';
      }
    }
    
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_supermarket_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-300 font-sans" dir="rtl">
        <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-600">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-center text-slate-900 mb-2">الوصول للإعدادات مقفل</h2>
          <p className="text-slate-500 text-center mb-6 text-sm">يرجى إدخال كلمة مرور الإعدادات للمتابعة</p>
          
          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={e => setPasswordInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center tracking-widest text-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                placeholder="••••"
                dir="ltr"
                autoFocus
              />
            </div>
            {error && (
              <p className="text-red-500 text-sm text-center font-medium animate-in shake">{error}</p>
            )}
            <button
              type="submit"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-primary-600/20"
            >
              فتح الإعدادات
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium py-3 rounded-xl transition-all"
            >
              رجوع
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-xs text-slate-400">
              كلمة المرور الافتراضية هي <span className="font-mono text-slate-600 bg-slate-100 px-1 rounded">0000</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-slate-400" />
          الإعدادات العامة
        </h2>
        <p className="text-slate-500 mt-1">إدارة إعدادات وتفضيلات النظام</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">بيانات السوبر ماركت</h3>
        <div className="max-w-md space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">اسم البرنامج / السوبر ماركت</label>
            <input 
              type="text" 
              value={appName} 
              onChange={e => setAppName(e.target.value)} 
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" 
              placeholder="مثال: سوبر ماركت النور"
            />
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-bold text-slate-900 mb-3">إعدادات العتاد (Hardware)</h4>
            
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={printerEnabled}
                  onChange={(e) => setPrinterEnabled(e.target.checked)}
                  className="w-5 h-5 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-slate-700">تفعيل طابعة الإيصالات</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={cashDrawerEnabled}
                  onChange={(e) => setCashDrawerEnabled(e.target.checked)}
                  className="w-5 h-5 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-slate-700">تفعيل درج النقدية التلقائي</span>
              </label>

              <div className="pt-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">بادئة باركود ميزان الباركود (عادة 20 أو 2)</label>
                <input 
                  type="text" 
                  value={scaleBarcodePrefix} 
                  onChange={e => setScaleBarcodePrefix(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" 
                  placeholder="20"
                />
                <p className="text-xs text-slate-500 mt-1">يستخدم للتعرف التلقائي على الباركود المطبوع من ميزان الجبنة/اللحوم</p>
              </div>
            </div>
          </div>
          
          <div className="pt-4 border-t border-slate-100 mt-4">
            <h4 className="font-bold text-slate-900 mb-3">نظام نقاط الولاء</h4>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={loyaltyActive}
                  onChange={(e) => setLoyaltyActive(e.target.checked)}
                  className="w-5 h-5 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-slate-700">تفعيل نظام نقاط الولاء للعملاء</span>
              </label>
              
              {loyaltyActive && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">قيمة المشتريات لاكتساب 1 نقطة (ج.م)</label>
                    <input 
                      type="number" 
                      min="1"
                      value={pointsEarnRate} 
                      onChange={e => setPointsEarnRate(Number(e.target.value))} 
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">قيمة خصم النقطة الواحدة (ج.م)</label>
                    <input 
                      type="number" 
                      min="0.1"
                      step="0.1"
                      value={pointsValue} 
                      onChange={e => setPointsValue(Number(e.target.value))} 
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all" 
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button 
            onClick={handleSaveConfig}
            className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors gap-2 font-medium mt-4"
          >
            <Save className="w-4 h-4" />
            <span>حفظ الإعدادات</span>
          </button>
        </div>
      </div>

      {currentUser?.role === 'admin' && (
        <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6 relative overflow-hidden mt-6">
          <div className="absolute top-0 right-0 w-2 h-full bg-red-500"></div>
          <h3 className="text-lg font-bold text-slate-900 mb-4 text-red-700">إعدادات الأمان (للمدير الرئيسي فقط)</h3>
          
          <div className="max-w-md space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">تغيير كلمة مرور الإعدادات</label>
                <input 
                  type="password" 
                  value={newPassword} 
                  onChange={e => setNewPassword(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all" 
                  placeholder="أدخل كلمة المرور الجديدة"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                />
                <p className="text-xs text-slate-500 mt-2">
                  كلمة المرور هذه تستخدم كطبقة حماية إضافية قبل الدخول لصفحة الإعدادات.
                </p>
              </div>
              <button 
                onClick={handleSavePassword}
                disabled={!newPassword.trim()}
                className="inline-flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Lock className="w-4 h-4" />
                <span>تحديث كلمة المرور</span>
              </button>
            </div>

            <div className="pt-6 border-t border-red-100">
              <h4 className="text-md font-bold text-slate-900 mb-2">النسخ الاحتياطي لقاعدة البيانات</h4>
              <p className="text-sm text-slate-500 mb-4">
                تنزيل نسخة احتياطية كاملة من بيانات النظام بصيغة JSON. يوصى بعمل ذلك بشكل دوري.
              </p>
              <button 
                onClick={handleBackup}
                className="inline-flex items-center justify-center px-4 py-3 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors gap-2 font-bold w-full sm:w-auto shadow-sm"
              >
                <Download className="w-5 h-5" />
                <span>تنزيل نسخة احتياطية (Backup)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
