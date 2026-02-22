import { NavLink } from 'react-router-dom';
import { FiPieChart, FiDollarSign, FiTrendingUp } from 'react-icons/fi';

const navItems = [
  {
    path: '/analytics',
    label: 'Portfolio Analytics',
    icon: FiPieChart,
    description: 'Explore portfolio composition and performance'
  },
  {
    path: '/cashflow',
    label: 'Cash Flow Projection',
    icon: FiDollarSign,
    description: 'Model returns and calculate IRR'
  },
  {
    path: '/scenarios',
    label: 'Scenario Analysis',
    icon: FiTrendingUp,
    description: 'Compare base, stress, and upside cases'
  }
];

export function Sidebar() {
  return (
    <nav className="w-64 bg-gray-900 text-gray-300 flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">LP</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Lending</div>
            <div className="text-xs text-gray-500">Portfolio Analysis</div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }
              `}
            >
              <Icon className="w-5 h-5" />
              <div className="flex-1">
                <div>{item.label}</div>
                <div className="text-xs opacity-70 font-normal">{item.description}</div>
              </div>
            </NavLink>
          );
        })}
      </div>

      <div className="p-3 border-t border-gray-800">
        <div className="text-xs text-gray-600 px-3">
          Built for Aravalli Capital<br />
          Associate Assessment
        </div>
      </div>
    </nav>
  );
}
