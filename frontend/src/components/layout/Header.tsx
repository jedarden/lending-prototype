import { FiMenu } from 'react-icons/fi';

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const buildTime = new Date(__BUILD_TIME__).toLocaleDateString();

  return (
    <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Hamburger menu for mobile - 44px minimum touch target */}
        <button
          onClick={onMenuClick}
          className="lg:hidden text-gray-600 hover:text-gray-900 p-3 -ml-3 min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label="Open menu"
        >
          <FiMenu className="w-6 h-6" />
        </button>

        <h1 className="text-base sm:text-xl font-bold text-gray-900 truncate">
          Lending Portfolio Analysis Tool
        </h1>
        <span className="hidden sm:inline-block text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
          v{__APP_VERSION__}
        </span>
      </div>
      <div className="text-xs text-gray-400 hidden md:block">
        {__COMMIT_SHA__.slice(0, 7)} · {buildTime}
      </div>
    </header>
  );
}
