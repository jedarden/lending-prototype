// ============================================================================
// US Choropleth Map Component
// Displays state-by-state UPB distribution using react-simple-maps
// Color scale based on Unpaid Principal Balance (UPB)
// Includes toggle for table view with sortable columns
// ============================================================================

import { useState, useMemo } from 'react';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { scaleSequential } from 'd3-scale';
import { interpolateBlues } from 'd3-scale-chromatic';
import type { Stratification } from '@/lib/types';

const geoUrl = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json';

type ViewMode = 'map' | 'table';

// State code to full name mapping
const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas',
  CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana',
  IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin',
  WY: 'Wyoming',
};

// FIPS to state code mapping (react-simple-maps uses FIPS codes)
const FIPS_TO_STATE: Record<string, string> = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA',
  '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL',
  '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN',
  '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME',
  '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS',
  '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH',
  '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND',
  '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
  '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT',
  '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI',
  '56': 'WY',
};

export interface ChoroplethMapProps {
  stateData: Stratification[];
}

// Format UPB for display
function formatUPB(upb: number): string {
  if (upb >= 1e9) return `$${(upb / 1e9).toFixed(2)}B`;
  if (upb >= 1e6) return `$${(upb / 1e6).toFixed(1)}M`;
  if (upb >= 1e3) return `$${(upb / 1e3).toFixed(1)}K`;
  return `$${upb.toLocaleString()}`;
}

// Sort icon component - shows both arrows with active direction highlighted
function SortIcon({ direction }: { direction: 'asc' | 'desc' | null }) {
  return (
    <div className="inline-flex flex-col gap-0 -my-1 ml-1">
      {/* Up arrow */}
      <svg
        className={`w-3 h-3 ${direction === 'asc' ? 'text-blue-600' : 'text-gray-600'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" />
      </svg>
      {/* Down arrow */}
      <svg
        className={`w-3 h-3 ${direction === 'desc' ? 'text-blue-600' : 'text-gray-600'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

// Sortable field type for state table
type SortField = 'state' | 'upb' | 'pct_of_pool' | 'count';

export function ChoroplethMap({ stateData }: ChoroplethMapProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [hoveredState, setHoveredState] = useState<{
    name: string;
    upb: number;
    count: number;
    pct: number;
    x: number;
    y: number;
  } | null>(null);

  // Table sorting state
  const [sortField, setSortField] = useState<SortField>('upb');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Create a map of state codes to data for quick lookup
  const stateDataMap = useMemo(() => {
    const map = new Map<string, Stratification>();
    stateData.forEach((state) => {
      map.set(state.segment, state);
    });
    return map;
  }, [stateData]);

  // Find max UPB for color scale
  const maxUpb = useMemo(() => {
    return Math.max(...stateData.map((s) => s.upb));
  }, [stateData]);

  // Create color scale
  const colorScale = useMemo(() => {
    return scaleSequential(interpolateBlues).domain([0, maxUpb]);
  }, [maxUpb]);

  // Handle column header click for sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if clicking same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new field and default to desc
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Sort state data based on current sort field and direction
  const sortedStateData = useMemo(() => {
    return [...stateData].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      // Get values based on sort field
      switch (sortField) {
        case 'state':
          aVal = STATE_NAMES[a.segment] || a.segment;
          bVal = STATE_NAMES[b.segment] || b.segment;
          break;
        case 'upb':
          aVal = a.upb;
          bVal = b.upb;
          break;
        case 'pct_of_pool':
          aVal = a.pct_of_pool;
          bVal = b.pct_of_pool;
          break;
        case 'count':
          aVal = a.count;
          bVal = b.count;
          break;
        default:
          aVal = a.upb;
          bVal = b.upb;
      }

      // Compare values
      let cmp: number;
      if (typeof aVal === 'string') {
        cmp = aVal.localeCompare(bVal as string);
      } else {
        cmp = aVal - (bVal as number);
      }

      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [stateData, sortField, sortDirection]);

  return (
    <div className="bg-white rounded-lg shadow p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
        <h2 className="text-base sm:text-lg font-semibold">Unpaid Principal Balance by State</h2>

        {/* View Toggle Button */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
              viewMode === 'map'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Map
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
              viewMode === 'table'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {/* Map Container */}
      {viewMode === 'map' && (
        <div
          className="relative w-full aspect-[16/9] max-h-[250px] sm:max-h-[350px] lg:max-h-[400px]"
          role="img"
          aria-label="Choropleth map of the United States showing Unpaid Principal Balance distribution by state. Darker blue colors indicate higher UPB values. Hover over states for detailed information."
        >
          <ComposableMap
            projection="geoAlbersUsa"
            style={{ width: '100%', height: '100%' }}
          >
            <Geographies geography={geoUrl}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const fips = geo.id;
                  const stateCode = FIPS_TO_STATE[fips];
                  const state = stateDataMap.get(stateCode);
                  const upb = state?.upb ?? 0;
                  const stateName = STATE_NAMES[stateCode] || stateCode;
                  const hasData = !!state;

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      style={{
                        default: { fill: hasData ? colorScale(upb) : '#f3f4f6', outline: 'none' },
                        hover: {
                          fill: hasData ? colorScale(upb) : '#d1d5db',
                          outline: 'none',
                          stroke: '#1f2937',
                          strokeWidth: 1,
                        },
                        pressed: { outline: 'none' },
                      }}
                      onMouseEnter={(e) => {
                        if (state) {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                          if (parentRect) {
                            setHoveredState({
                              name: stateName,
                              upb: state.upb,
                              count: state.count,
                              pct: state.pct_of_pool,
                              x: rect.left - parentRect.left + rect.width / 2,
                              y: rect.top - parentRect.top,
                            });
                          }
                        }
                      }}
                      onMouseLeave={() => setHoveredState(null)}
                    />
                  );
                })
              }
            </Geographies>
          </ComposableMap>

          {/* Hover Tooltip - positioned near hovered state */}
          {hoveredState && (
            <div
              className="absolute bg-gray-900 text-white px-3 py-2 rounded-lg shadow-lg text-sm z-10 pointer-events-none -translate-x-1/2 -mt-full"
              style={{
                left: `${hoveredState.x}px`,
                top: `${hoveredState.y}px`,
              }}
            >
              <p className="font-semibold">{hoveredState.name}</p>
              <p>UPB: {formatUPB(hoveredState.upb)}</p>
              <p>Loans: {hoveredState.count.toLocaleString()}</p>
              <p>{hoveredState.pct.toFixed(2)}% of pool</p>
            </div>
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th
                  className="py-3 px-2 text-left font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
                  onClick={() => handleSort('state')}
                >
                  <div className="flex items-center">
                    <span>State</span>
                    <SortIcon direction={sortField === 'state' ? sortDirection : null} />
                  </div>
                </th>
                <th
                  className="py-3 px-2 text-right font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
                  onClick={() => handleSort('upb')}
                >
                  <div className="flex items-center justify-end">
                    <span>UPB</span>
                    <SortIcon direction={sortField === 'upb' ? sortDirection : null} />
                  </div>
                </th>
                <th
                  className="py-3 px-2 text-right font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
                  onClick={() => handleSort('pct_of_pool')}
                >
                  <div className="flex items-center justify-end">
                    <span>%</span>
                    <SortIcon direction={sortField === 'pct_of_pool' ? sortDirection : null} />
                  </div>
                </th>
                <th
                  className="py-3 px-2 text-right font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
                  onClick={() => handleSort('count')}
                >
                  <div className="flex items-center justify-end">
                    <span>Count</span>
                    <SortIcon direction={sortField === 'count' ? sortDirection : null} />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedStateData.map((state) => {
                const stateName = STATE_NAMES[state.segment] || state.segment;
                return (
                  <tr key={state.segment} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-2 text-gray-900">{stateName}</td>
                    <td className="py-3 px-2 text-right text-gray-700">{formatUPB(state.upb)}</td>
                    <td className="py-3 px-2 text-right text-gray-700">{state.pct_of_pool.toFixed(2)}%</td>
                    <td className="py-3 px-2 text-right text-gray-700">{state.count.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend - only show in map mode */}
      {viewMode === 'map' && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>$0</span>
            <span>UPB Distribution</span>
            <span>{formatUPB(maxUpb)}</span>
          </div>
          <div
            className="h-3 rounded-full"
            style={{
              background: `linear-gradient(to right, ${colorScale(0)}, ${colorScale(maxUpb)})`,
            }}
          />
        </div>
      )}
    </div>
  );
}
