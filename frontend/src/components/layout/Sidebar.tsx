import { NavLink } from 'react-router-dom';
import { FiPieChart, FiDollarSign, FiTrendingUp, FiActivity, FiFileText, FiX } from 'react-icons/fi';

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
  },
  {
    path: '/performance',
    label: 'Performance Monitor',
    icon: FiActivity,
    description: 'Track app performance and metrics'
  },
  {
    path: '/writeup',
    label: 'Technical Writeup',
    icon: FiFileText,
    description: 'Methodology and portfolio insights'
  }
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <nav className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-64 bg-gray-900 text-gray-300 flex flex-col
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Close button for mobile - 44px minimum touch target */}
        <div className="lg:hidden absolute top-4 right-4">
          <button
            onClick={onClose}
          aria-hidden="true"
            className="text-gray-400 hover:text-white p-3 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close menu"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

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
                onClick={() => onClose()}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px]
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
            Portfolio Analysis Tool<br />
            Technical Assessment
          </div>
        </div>
      </nav>
    </>
  );
}
