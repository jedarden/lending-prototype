// ============================================================================
// Header Component
// Displays the page title and current version info
// ============================================================================

export function Header() {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Loan Portfolio Investment Analysis
          </h2>
          <p className="text-sm text-gray-500">
            Lending Club 2007-2018 Dataset • 2.26M Loans
          </p>
        </div>
        <div className="text-right text-sm text-gray-500">
          <p>v0.1.0</p>
        </div>
      </div>
    </header>
  );
}
