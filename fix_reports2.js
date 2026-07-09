import fs from 'fs';
let content = fs.readFileSync('src/pages/Reports.tsx', 'utf8');
content = content.replace(
  /{dailyStats.totalPointsDiscount > 0 && \([\s\S]*?{monthlyStats.totalPointsDiscount/g,
  "{monthlyStats.totalPointsDiscount > 0 && (\n            <div className=\"bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between\">\n              <div className=\"flex justify-between items-start mb-4\">\n                <div className=\"w-12 h-12 bg-violet-100 text-violet-600 rounded-xl flex items-center justify-center\">\n                  <DollarSign className=\"w-6 h-6\" />\n                </div>\n              </div>\n              <p className=\"text-slate-500 font-medium mb-1\">خصومات نقاط الولاء المستبدلة</p>\n              <h3 className=\"text-2xl font-black text-violet-600\">{monthlyStats.totalPointsDiscount"
);
fs.writeFileSync('src/pages/Reports.tsx', content);
