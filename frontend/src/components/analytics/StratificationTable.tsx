import { useState } from 'react';
import { data } from '@/lib/data/loader';

type StratificationType = 'grade' | 'term' | 'purpose' | 'state' | 'vintage';

/**
 * StratificationTable Component
 * Displays stratified portfolio data by various dimensions
 */
export function StratificationTable() {
  const [selectedTab, setSelectedTab] = useState<StratificationType>('grade');

  const tabs: { key: StratificationType; label: string }[] = [
    { key: 'grade', label: 'By Grade' },
    { key: 'term', label: 'By Term' },
    { key: 'purpose', label: 'By Purpose' },
    { key: 'state', label: 'By State' },
    { key: 'vintage', label: 'By Vintage' },
  ];

  const stratificationData = data.stratifications[selectedTab];

  return (
    <div className="card">
      <div className="flex border-b">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium ${
              selectedTab === tab.key
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Segment</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">UPB</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Count</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% of Pool</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Avg Rate</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">CDR</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {stratificationData.map((row, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-900">{row.segment}</td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right">
                  ${(row.upb / 1000).toFixed(0)}K
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right">{row.count}</td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right">
                  {(row.pct_of_pool * 100).toFixed(1)}%
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right">
                  {(row.avg_rate * 100).toFixed(2)}%
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 text-right">
                  {(row.cdr * 100).toFixed(2)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
