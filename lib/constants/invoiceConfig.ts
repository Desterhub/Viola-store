import { WATERMARK_CONFIG } from "./watermark";

export interface DigitalSignatureConfig {
  enabled: boolean;
  forEntityText: string;
  signatoryName: string;
  designation: string;
  signatureStyle: "green_stamp" | "burgundy_seal" | "gold_badge" | "custom_image";
  signatureImageUrl?: string;
  signedDateText: string;
  statutoryActText: string;
}

export interface CompanyInvoiceDetails {
  companyName: string;
  legalEntity: string;
  tagline: string;
  studioAddress: string;
  cityStatePin: string;
  gstin: string;
  pan: string;
  cin: string;
  state: string;
  stateCode: string;
  placeOfSupply: string;
  supportEmail: string;
  supportPhone: string;
  website: string;
}

export interface InvoiceHeaderConfig {
  logoUrl: string;
  logoWidthPx: number;
  brandName: string;
  tagline: string;
  title: string;
  statutoryReference: string;
  badgeText: string;
}

export interface InvoiceThemeConfig {
  primaryColor: string; // Deep Burgundy #581825
  secondaryColor: string; // Wine Red #7A2033
  accentGold: string; // Champagne Gold #C9A227
  cardHeaderBg: string; // Warm Ivory / Mauve #F5EAE6
  cardBorder: string; // Muted Beige #EBE0D6
  tableHeaderBg: string; // Solid Deep Burgundy #581825
  grandTotalBg: string; // Solid Deep Burgundy #581825
  footerBarBg: string; // Solid Deep Burgundy #581825
  fontHeading: "serif" | "sans";
}

export interface InvoiceCustomerLabels {
  billToHeader: string;
  invoiceDetailsHeader: string;
  customerCategoryDefault: string;
  reverseChargeDefault: string;
}

export interface InvoiceTableConfig {
  showSr: boolean;
  showDescription: boolean;
  showHsn: boolean;
  showQty: boolean;
  showRate: boolean;
  showTaxable: boolean;
  showGst: boolean;
  showTotal: boolean;
  customHeaderBg?: string;
}

export interface InvoiceWatermarkSettings {
  enabled: boolean;
  opacity: number; // 0.05 to 0.50 (default 0.12 or 0.32)
  widthPercent: number; // 35 to 70
  verticalPosition: "center" | "top" | "lower" | "custom";
  topPercent: number; // 18 to 82 (default 50)
  rotationDeg: number;
  customImageUrl?: string;
}

export interface InvoiceBankDetails {
  showBottomBar: boolean;
  bankName: string;
  accountNo: string;
  ifsc: string;
  branch: string;
}

export interface InvoiceDeclarationConfig {
  termsHeading: string;
  bullet1: string;
  bullet2: string;
}

export interface InvoiceNumberingConfig {
  prefix: string;
  sequenceDigits: number;
}

export interface InvoiceCustomizationConfig {
  header: InvoiceHeaderConfig;
  theme: InvoiceThemeConfig;
  company: CompanyInvoiceDetails;
  customerLabels: InvoiceCustomerLabels;
  table: InvoiceTableConfig;
  watermark: InvoiceWatermarkSettings;
  signature: DigitalSignatureConfig;
  bankDetails: InvoiceBankDetails;
  declaration: InvoiceDeclarationConfig;
  numbering: InvoiceNumberingConfig;
  // Deprecated compatibility fields
  declarationText?: string;
  warrantyText?: string;
}

export interface TemplateVersionRecord {
  id: string;
  version: number;
  name: string;
  savedAt: string;
  adminName: string;
  summary: string;
  config: InvoiceCustomizationConfig;
}

/**
 * EXACT APPROVED REFERENCE INVOICE CONFIGURATION (VIOLA Master Template)
 * Matches the approved invoice reference design pixel-for-pixel.
 */
export const DEFAULT_INVOICE_CONFIG: InvoiceCustomizationConfig = {
  header: {
    logoUrl: "/assets/viola_logo.svg",
    logoWidthPx: 96,
    brandName: "VIOLA",
    tagline: "PREMIUM AUDIO & ACOUSTIC RETAIL",
    title: "TAX INVOICE",
    statutoryReference: "(Issued under Rule 46 of CGST Rules, 2017)",
    badgeText: "ORIGINAL FOR RECIPIENT",
  },
  theme: {
    primaryColor: "#581825", // Approved Deep Burgundy
    secondaryColor: "#7A2033",
    accentGold: "#C9A227", // Champagne Gold
    cardHeaderBg: "#F5EAE6", // Soft Mauve / Warm Ivory Header
    cardBorder: "#EBE0D6",
    tableHeaderBg: "#581825", // Deep Burgundy Table Header
    grandTotalBg: "#581825", // Deep Burgundy Grand Total Box
    footerBarBg: "#581825", // Full-width Bottom Bank Bar
    fontHeading: "serif",
  },
  company: {
    companyName: "VIOLA",
    legalEntity: "VIOLA AUDIO PRIVATE LIMITED",
    tagline: "PREMIUM AUDIO & ACOUSTIC RETAIL",
    studioAddress: "Acoustic Studio, Bandra West, Mumbai, Maharashtra 400050",
    cityStatePin: "Mumbai, Maharashtra 400050",
    gstin: "27AABCU9603R1ZM",
    pan: "AABCU9603R",
    cin: "U32109MH2023PTC401829",
    state: "Maharashtra",
    stateCode: "27",
    placeOfSupply: "Maharashtra (27)",
    supportEmail: "redefineaudio@gmail.com",
    supportPhone: "+91 84240 34536",
    website: "www.violaaudio.in",
  },
  customerLabels: {
    billToHeader: "BILL TO (RECEIVER)",
    invoiceDetailsHeader: "INVOICE DETAILS",
    customerCategoryDefault: "Unregistered (Consumer)",
    reverseChargeDefault: "No",
  },
  table: {
    showSr: true,
    showDescription: true,
    showHsn: true,
    showQty: true,
    showRate: true,
    showTaxable: true,
    showGst: true,
    showTotal: true,
    customHeaderBg: "#581825",
  },
  watermark: {
    enabled: true,
    opacity: 0.12, // 12% opacity - faint, clear, and doesn't interfere with text readability
    widthPercent: 54, // 54% width of A4 canvas
    verticalPosition: "center",
    topPercent: 50,
    rotationDeg: 0, // 0° straight horizontal
    customImageUrl: "",
  },
  signature: {
    enabled: true,
    forEntityText: "For VIOLA AUDIO PRIVATE LIMITED",
    signatoryName: "Harsh Shah",
    designation: "Authorised Signatory",
    signatureStyle: "green_stamp",
    signatureImageUrl: "",
    signedDateText: "Digitally Signed",
    statutoryActText: "Registered under Central Goods and Services Tax Act 2017",
  },
  bankDetails: {
    showBottomBar: true,
    bankName: "HDFC Bank Ltd",
    accountNo: "50288884727184",
    ifsc: "HDFC0000084",
    branch: "Bandra West, Mumbai",
  },
  declaration: {
    termsHeading: "TERMS & WARRANTY CONDITIONS:",
    bullet1:
      "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
    bullet2:
      "Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice.",
  },
  numbering: {
    prefix: "VLA-",
    sequenceDigits: 5,
  },
  declarationText:
    "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
  warrantyText:
    "Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice.",
};

/**
 * Merge helper ensuring full backward compatibility with previously stored configs
 */
export function mergeInvoiceConfig(raw: any): InvoiceCustomizationConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_INVOICE_CONFIG;

  return {
    ...DEFAULT_INVOICE_CONFIG,
    ...raw,
    header: { ...DEFAULT_INVOICE_CONFIG.header, ...(raw.header || {}) },
    theme: { ...DEFAULT_INVOICE_CONFIG.theme, ...(raw.theme || {}) },
    company: { ...DEFAULT_INVOICE_CONFIG.company, ...(raw.company || {}) },
    customerLabels: { ...DEFAULT_INVOICE_CONFIG.customerLabels, ...(raw.customerLabels || {}) },
    table: { ...DEFAULT_INVOICE_CONFIG.table, ...(raw.table || {}) },
    watermark: { ...DEFAULT_INVOICE_CONFIG.watermark, ...(raw.watermark || {}) },
    signature: { ...DEFAULT_INVOICE_CONFIG.signature, ...(raw.signature || {}) },
    bankDetails: { ...DEFAULT_INVOICE_CONFIG.bankDetails, ...(raw.bankDetails || {}) },
    declaration: { ...DEFAULT_INVOICE_CONFIG.declaration, ...(raw.declaration || {}) },
    numbering: { ...DEFAULT_INVOICE_CONFIG.numbering, ...(raw.numbering || {}) },
  };
}
