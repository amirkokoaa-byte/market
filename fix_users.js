import fs from 'fs';
let content = fs.readFileSync('src/pages/Users.tsx', 'utf8');

// Replace lucide imports
content = content.replace(
  /import { Plus, Search, Trash2, ShieldCheck, UserCog } from 'lucide-react';/,
  "import { Plus, Search, Trash2, ShieldCheck, UserCog, Edit, Settings } from 'lucide-react';"
);

// Import navItems from Sidebar
content = content.replace(
  /import { User, Role } from '\.\.\/types';/,
  "import { User, Role } from '../types';\nimport { navItems } from '../components/Sidebar';"
);

// Add state for editing user and permissions
const stateToAdd = `  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permissionsUser, setPermissionsUser] = useState<User | null>(null);
  const [allowedPaths, setAllowedPaths] = useState<string[]>([]);`;

content = content.replace(
  /const \[searchTerm, setSearchTerm\] = useState\(''\);/,
  "const [searchTerm, setSearchTerm] = useState('');\n" + stateToAdd
);

// Add updateUser logic in handleSubmit (if it's adding or editing)
// Wait, handleSubmit currently only adds. Let's rewrite the isAdding part and add the modals.

const modalsToAdd = `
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
`;

content = content.replace(
  /{isAdding && \(/,
  modalsToAdd + "\n      {isAdding && ("
);

// Add the buttons to the table
content = content.replace(
  /<button \n                             onClick={\(\) => {\n                              if\(window\.confirm\('هل أنت متأكد من حذف هذا المستخدم؟'\)\) {\n                                deleteUser\(user\.id\);\n                              }\n                            }}\n                            className="p-1\.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"\n                          >\n                            <Trash2 className="w-4 h-4" \/>\n                          <\/button>/,
  `<button 
                            onClick={() => {
                              setPermissionsUser(user);
                              setAllowedPaths(user.allowedPaths || navItems.filter(i => i.roles.includes(user.role)).map(i => i.path));
                            }}
                            title="صلاحيات"
                            className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setEditingUser(user)}
                            title="تعديل"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                             onClick={() => {
                              if(window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
                                deleteUser(user.id);
                              }
                            }}
                            title="حذف"
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>`
);

content = content.replace(/const { currentUser, users, addUser, deleteUser } = useDatabase\(\);/, "const { currentUser, users, addUser, deleteUser, updateUser } = useDatabase();");

fs.writeFileSync('src/pages/Users.tsx', content);
