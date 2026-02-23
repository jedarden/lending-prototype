import packageJson from '../../../package.json';

const BUILD_TIME = new Date().toISOString().split('T')[0];
const GIT_SHA = import.meta.env.VITE_GIT_SHA || 'd4da742';

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 px-3 sm:px-6 py-3 text-center text-xs text-gray-500">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
        <div>
          Lending Portfolio Analysis Tool · Aravalli Capital Associate Assessment
        </div>
        <div className="flex items-center gap-2 text-gray-400">
          <span>v{packageJson.version}</span>
          <span>·</span>
          <span title={`Git commit: ${GIT_SHA}`}>{GIT_SHA.substring(0, 7)}</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{BUILD_TIME}</span>
        </div>
      </div>
    </footer>
  );
}
