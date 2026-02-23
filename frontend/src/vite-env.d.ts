/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

// Allow importing markdown files as raw strings
declare module '*.md?raw' {
  const content: string;
  export default content;
}

declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;
declare const __COMMIT_SHA__: string;

// Environment variable types
interface ImportMetaEnv {
  readonly VITE_POSTHOG_API_KEY: string;
  readonly VITE_POSTHOG_HOST: string;
  readonly VITE_POSTHOG_ENABLED: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Type declarations for packages without built-in types
declare module 'react-simple-maps' {
  export interface GeographyStyle {
    default: {
      fill?: string;
      outline?: string;
      stroke?: string;
      strokeWidth?: number;
    };
    hover: {
      fill?: string;
      outline?: string;
      stroke?: string;
      strokeWidth?: number;
    };
    pressed: {
      fill?: string;
      outline?: string;
      stroke?: string;
      strokeWidth?: number;
    };
  }

  export interface ComposableGeographyProps {
    geography: any;
    onMouseEnter?: (geography: any) => void;
    onMouseLeave?: (geography: any) => void;
    onClick?: (geography: any) => void;
    style?: GeographyStyle;
    className?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    tabIndex?: number;
    role?: string;
    'aria-label'?: string;
  }

  export interface GeographiesProps {
    children: React.ReactNode | ((props: { geographies: any[] }) => React.ReactNode);
    geography: string | any[] | ((geography: any) => any[]);
  }

  export interface GeographyProps extends ComposableGeographyProps {}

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
    className?: string;
    style?: React.CSSProperties;
  }

  export const ComposableMap: React.FC<ComposableMapProps>;
}

declare module 'd3-scale-chromatic' {
  export function interpolateBlues(t: number): string;
  export function interpolateGreens(t: number): string;
  export function interpolateReds(t: number): string;
  export const schemeBlues: readonly string[];
  export const schemeGreens: readonly string[];
  export const schemeReds: readonly string[];
}
