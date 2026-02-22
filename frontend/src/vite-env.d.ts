/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;
declare const __COMMIT_SHA__: string;

// Type declarations for packages without built-in types
declare module 'react-simple-maps' {
  export interface ComposableGeographyProps {
    geography: any;
    onMouseEnter?: (geography: any) => void;
    onMouseLeave?: (geography: any) => void;
    onClick?: (geography: any) => void;
    style?: any;
  }
  export interface GeographiesProps {
    children: React.ReactNode;
    geography: string | any[] | ((geography: any) => any[]);
  }
  export interface GeographyProps extends ComposableGeographyProps {}
  export interface GeographyProps {}

  export const Geographies: React.FC<GeographiesProps>;
  export const Geography: React.FC<GeographyProps>;
  export interface MarkerProps {
    coordinates: [number, number];
    children: React.ReactNode;
  }
  export const Marker: React.FC<MarkerProps>;
  export interface ZoomableGroupProps {
    children: React.ReactNode;
    zoom?: number;
    center?: [number, number];
    minZoom?: number;
    maxZoom?: number;
    onMoveEnd?: (coordinates: { zoom: number; center: [number, number] }) => void;
  }
  export const ZoomableGroup: React.FC<ZoomableGroupProps>;
  export interface ComposableMapProps {
    children: React.ReactNode;
    projection?: string | ((geo: any) => any);
    width?: number;
    height?: number;
  }
  export const ComposableMap: React.FC<ComposableMapProps>;
}

declare module 'd3-scale-chromatic' {
  export function interpolateBlues(t: number): string;
  export function interpolateGreens(t: number): string;
  export function interpolateReds(t: number): string;
  export function schemeBlues: readonly string[];
  export function schemeGreens: readonly string[];
  export function schemeReds: readonly string[];
}
