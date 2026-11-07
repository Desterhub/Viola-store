import { WATERMARK_CONFIG } from "./watermark";

export interface DigitalSignatureConfig {
  enabled: boolean;
  signatoryName: string;
  designation: string;
  signatureStyle: "green_stamp" | "burgundy_seal" | "gold_badge" | "custom_image";
  signatureImageUrl?: string;
  signedDateText?: string;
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
  supportEmail: string;
  supportPhone: string;
  website: string;
}

export interface InvoiceWatermarkSettings {
  enabled: boolean;
  opacity: number; // 0.15 to 0.50
  widthPercent: number; // 35 to 70
  verticalPosition: "center" | "top" | "lower" | "custom";
  topPercent: number; // 18 to 82 (default 50)
  rotationDeg: number;
}

export interface InvoiceCustomizationConfig {
  company: CompanyInvoiceDetails;
  watermark: InvoiceWatermarkSettings;
  signature: DigitalSignatureConfig;
  bankDetails: {
    bankName: string;
    accountNo: string;
    ifsc: string;
    branch: string;
  };
  declarationText: string;
  warrantyText: string;
}

export const DEFAULT_INVOICE_CONFIG: InvoiceCustomizationConfig = {
  company: {
    companyName: "VIOLA",
    legalEntity: "VIOLA AUDIO PRIVATE LIMITED",
    tagline: "Premium Audio & Acoustic Retail",
    studioAddress: "Acoustic Studio, Bandra West",
    cityStatePin: "Mumbai, Maharashtra 400050",
    gstin: "27AABCU9603R1ZM",
    pan: "AABCU9603R",
    cin: "U32109MH2023PTC401829",
    state: "Maharashtra",
    stateCode: "27",
    supportEmail: "support@violaaudio.in",
    supportPhone: "+91 98765 43210",
    website: "www.violaaudio.in",
  },
  watermark: {
    enabled: true,
    opacity: 0.32, // 32% - vividly visible original logo colors (magenta/purple wing & gray wordmark)
    widthPercent: 54, // 54% of page width
    verticalPosition: "center",
    topPercent: 50,
    rotationDeg: 0, // 0° straight horizontal
  },
  signature: {
    enabled: true,
    signatoryName: "Harsh Shah",
    designation: "Authorised Signatory",
    signatureStyle: "green_stamp",
    signatureImageUrl: "",
    signedDateText: "Digitally Signed",
  },
  bankDetails: {
    bankName: "HDFC Bank Ltd",
    accountNo: "50200084729104",
    ifsc: "HDFC0000084",
    branch: "Bandra West, Mumbai",
  },
  declarationText:
    "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
  warrantyText:
    "Covered under 1-Year Official Manufacturer Brand Warranty. Computer-generated tax invoice.",
};

