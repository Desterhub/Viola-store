import { VIOLA_WATERMARK_DATA_URI, VIOLA_LOGO_PNG_BASE64 } from "./watermarkData";

/**
 * Invoice & Bill Watermark Configuration
 *
 * Keep logo path, opacity, size, and rotation in this file so you can
 * easily adjust the watermark appearance across all invoice formats
 * (on-screen view, print/PDF preview, and email bills) without touching templates.
 */

export interface WatermarkConfig {
  /** Relative web path to the vector SVG logo */
  logoSvgPath: string;
  /** Relative web path to the fallback transparent PNG logo */
  logoPngPath: string;
  /** Direct base64 data URI (100% reliable, zero network/filesystem dependency) */
  dataUri: string;
  /** Direct raw base64 PNG string */
  base64Png: string;
  /** Faint opacity for watermark layer (0.08 to 0.12) */
  opacity: number;
  /** Width as a percentage of page width (40% to 50%) */
  widthPercent: number;
  /** Maximum pixel width to prevent oversized rendering on 4K screens */
  maxWidthPx: number;
  /** Minimum pixel width to maintain visibility on small phone viewports */
  minWidthPx: number;
  /** Intrinsic aspect ratio (width / height) - 188 / 143 for VIOLA logo */
  aspectRatio: number;
  /** Diagonal rotation angle in degrees (-20 to -30 degrees) */
  rotationDeg: number;
  /** Flag to enable or disable diagonal rotation */
  enableRotation: boolean;
  /** Prefer direct base64 data URI for zero-lag rendering */
  useDataUri: boolean;
  /** Repeat watermark on every page in multi-page bills & PDFs */
  repeatOnMultiPage: boolean;
}

export const WATERMARK_CONFIG: WatermarkConfig = {
  logoSvgPath: "/assets/viola_logo.svg",
  logoPngPath: "/assets/viola_logo.png",
  dataUri: VIOLA_WATERMARK_DATA_URI,
  base64Png: VIOLA_LOGO_PNG_BASE64,
  opacity: 0.32, // 32% opacity - clearly shows the purple wing emblem & gray wordmark colors while keeping text sharp
  widthPercent: 54, // 54% of page width
  maxWidthPx: 560, // capped for clean presentation on desktop
  minWidthPx: 260, // minimum size for mobile visibility
  aspectRatio: 188 / 143, // exact logo aspect ratio (~1.3147)
  rotationDeg: 0, // 0° straight horizontal orientation (no tilt)
  enableRotation: false, // straight horizontal watermark as requested
  useDataUri: true, // uses embedded base64 data URI to guarantee instant rendering on Vercel & offline
  repeatOnMultiPage: true, // fixed position repeats watermark across all printed pages
};

export default WATERMARK_CONFIG;
