// ============================================================================
// Sidebar Navigation Component
// Provides navigation between the three main modules
// ============================================================================

import { NavLink } from 'react-router-dom';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  description: string;
}

const navItems: NavItem[] = [
  {
    path: '/analytics',
    label: 'Portfolio',
    icon: '📊',
    description: 'Portfolio Analytics',
  },
  {
    path: '/cashflow',
    label: 'Cash Flow',
    icon: '💰',
    description: 'Cash Flow Projection',
  },
  {
    path: '/scenarios',
    label: 'Scenarios',
    icon: '📈',
    description: 'Scenario Analysis',
  },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col">
      {/* Logo/Title */}
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold">Lending Portfolio</h1>
        <p className="text-xs text-slate-400">Analysis Tool</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                  ${isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }
                `}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-700 text-xs text-slate-500">
        <p>Aravalli Capital</p>
        <p>Associate Assessment</p>
      </div>
    </aside>
  );
}
