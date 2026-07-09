import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf8');

const isAllowedLogic = `
  const isAllowed = (path: string, defaultRoles: Role[]) => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      return currentUser.allowedPaths.includes(path);
    }
    return defaultRoles.includes(currentUser.role);
  };
`;

// Remove the HR specific block completely
content = content.replace(
  /if \(currentUser\.role === 'hr'\) {[\s\S]*?return \([\s\S]*?<\/Router>\n    \);\n  }/,
  ""
);

// We need to import Role from types
content = content.replace(
  /import { UserCheck, LogOut } from 'lucide-react';/,
  "import { UserCheck, LogOut } from 'lucide-react';\nimport { Role } from './types';"
);

// Add isAllowed before the returns
content = content.replace(
  /if \(!currentUser\) {/,
  isAllowedLogic + "\n  if (!currentUser) {"
);

// We also need to determine the fallback route if they navigate to an unallowed route.
// A simple fallback is the first allowed path.
const getFallbackLogic = `
  const getFallbackRoute = () => {
    if (currentUser.role === 'admin') return '/';
    if (currentUser.allowedPaths && currentUser.allowedPaths.length > 0) {
      return currentUser.allowedPaths[0] || '/pos';
    }
    if (currentUser.role === 'employee') return '/pos';
    if (currentUser.role === 'hr') return '/hr';
    return '/pos';
  };
  const fallback = getFallbackRoute();
`;

content = content.replace(
  /return \(\n    <Router>/,
  getFallbackLogic + "\n  return (\n    <Router>"
);

// Replace all ['admin', ...].includes(currentUser.role) with isAllowed(path, [...])
content = content.replace(/\[([^\]]+)\]\.includes\(currentUser\.role\)/g, function(match, roles) {
  // It's hard to match exactly the path since it's in the route definition. Let's do it manually for each route.
  return "/* replaced */ true"; 
});
// Actually it's easier to use a regex that captures the route path.
