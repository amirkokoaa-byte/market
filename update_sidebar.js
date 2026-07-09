import fs from 'fs';
let content = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');
content = content.replace(
  /const filteredNavItems = navItems\.filter\(item =>[\s\S]*?currentUser && item\.roles\.includes\(currentUser\.role\)[\s\S]*?\);/,
  `const filteredNavItems = navItems.filter(item => {
    if (!currentUser) return false;
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      if (currentUser.role === 'admin') return true;
      return currentUser.allowedPaths.includes(item.path);
    }
    return item.roles.includes(currentUser.role);
  });`
);
fs.writeFileSync('src/components/Sidebar.tsx', content);
