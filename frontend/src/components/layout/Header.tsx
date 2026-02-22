import { __APP_VERSION__, __BUILD_TIME__, __COMMIT_SHA__ } from '../../../vite-env';

export function Header() {
  const buildTime = new Date(__BUILD_TIME__).toLocaleDateString();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-gray-900">
          Lending Portfolio Analysis Tool
        </h1>
        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
          v{__APP_VERSION__}
        </span>
      </div>
      <div className="text-xs text-gray-400">
        {__COMMIT_SHA__.slice(0, 7)} · {buildTime}
      </div>
    </header>
  );
}
