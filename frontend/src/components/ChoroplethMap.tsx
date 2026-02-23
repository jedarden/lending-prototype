// ============================================================================
// US Choropleth Map Component
// Displays state-by-state UPB distribution using react-simple-maps
// Color scale based on Unpaid Principal Balance (UPB)
// Includes toggle for table view
// ============================================================================

import { useState, useMemo } from 'react';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { scaleSequential } from 'd3-scale';
import { interpolateBlues } from 'd3-scale-chromatic';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import type { Stratification } from '@/lib/types';

const geoUrl = 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json';

type ViewMode = 'map' | 'table' | 'donut';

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

  // Sort state data by UPB (descending)
  const sortedStateData = useMemo(() => {
    return [...stateData].sort((a, b) => b.upb - a.upb);
  }, [stateData]);

  // Color palette for donut chart (top 10 states + "Others")
  const DONUT_COLORS = [
    '#3b82f6', // blue-500
    '#8b5cf6', // violet-500
    '#ec4899', // pink-500
    '#f59e0b', // amber-500
    '#10b981', // emerald-500
    '#06b6d4', // cyan-500
    '#f97316', // orange-500
    '#6366f1', // indigo-500
    '#14b8a6', // teal-500
    '#a855f7', // purple-500
    '#94a3b8', // slate-400 (Others)
  ];

  // Prepare data for donut chart (top 10 states + "Others")
  const donutData = useMemo(() => {
    const sortedByPct = [...stateData].sort((a, b) => b.pct_of_pool - a.pct_of_pool);
    const top10 = sortedByPct.slice(0, 10);
    const others = sortedByPct.slice(10);

    const result = top10.map(state => ({
      name: STATE_NAMES[state.segment] || state.segment,
      value: state.pct_of_pool,
      upb: state.upb,
      count: state.count,
    }));

    if (others.length > 0) {
      const othersTotal = others.reduce((sum, state) => sum + state.pct_of_pool, 0);
      const othersUpb = others.reduce((sum, state) => sum + state.upb, 0);
      const othersCount = others.reduce((sum, state) => sum + state.count, 0);
      result.push({
        name: `Others (${others.length} states)`,
        value: othersTotal,
        upb: othersUpb,
        count: othersCount,
      });
    }

    return result;
  }, [stateData]);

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
            onClick={() => setViewMode('donut')}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
              viewMode === 'donut'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Donut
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
        <div className="relative w-full aspect-[16/9] max-h-[250px] sm:max-h-[350px] lg:max-h-[400px]">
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

      {/* Donut Chart View */}
      {viewMode === 'donut' && (
        <div className="w-full h-[300px] sm:h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={donutData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="60%"
                outerRadius="80%"
                paddingAngle={2}
                label={(entry) => `${entry.name}: ${entry.value.toFixed(1)}%`}
                labelLine={{ stroke: '#9ca3af', strokeWidth: 1 }}
              >
                {donutData.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={DONUT_COLORS[index % DONUT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any, _name: any, props: any) => {
                  const data = props.payload;
                  return [
                    `${Number(value).toFixed(2)}%`,
                    `${formatUPB(data.upb)} (${data.count.toLocaleString()} loans)`,
                  ];
                }}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                wrapperStyle={{ fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-3 px-2 text-left font-medium text-gray-700">State</th>
                <th className="py-3 px-2 text-right font-medium text-gray-700">UPB</th>
                <th className="py-3 px-2 text-right font-medium text-gray-700">%</th>
                <th className="py-3 px-2 text-right font-medium text-gray-700">Count</th>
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
