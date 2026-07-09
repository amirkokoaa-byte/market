import fs from 'fs';
let content = fs.readFileSync('src/pages/Reports.tsx', 'utf8');
const parts = content.split('monthlyStats.totalExpenses');
if (parts.length > 1) {
  let firstPart = parts[0];
  const lastIndex = firstPart.lastIndexOf('dailyStats.totalPointsDiscount');
  if (lastIndex !== -1) {
     const toReplace = firstPart.substring(lastIndex - 30);
     const newToReplace = toReplace.replace(/dailyStats/g, 'monthlyStats');
     firstPart = firstPart.substring(0, lastIndex - 30) + newToReplace;
     content = firstPart + 'monthlyStats.totalExpenses' + parts[1];
     fs.writeFileSync('src/pages/Reports.tsx', content);
  }
}
