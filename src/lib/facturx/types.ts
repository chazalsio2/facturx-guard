export type FacturXProfile =
  | 'MINIMUM'
  | 'BASIC_WL'
  | 'BASIC'
  | 'EN16931' // Comfort
  | 'EXTENDED';

export type IssueSeverity = 'ERROR' | 'WARNING' | 'INFO';

export type IssueCategory =
  | 'MANDATORY_MENTION'
  | 'SYNTAX_XML'
  | 'ARITHMETIC'
  | 'LEGAL_ID'
  | 'PROFILE_COMPLIANCE'
  | 'SECURITY';

export interface ValidationIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  ruleCode: string;
  message: string;
  path?: string;
  autoFixable: boolean;
  fixSuggestion?: string;
}

export interface InvoiceParty {
  name: string;
  siren?: string;
  siret?: string;
  vatNumber?: string;
  country: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitCode: string;
  unitPrice: number;
  vatRate: number;
  lineTotalNet: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate?: string;
  currency: string;
  profile: FacturXProfile;
  rawProfileUrn?: string;
  seller: InvoiceParty;
  buyer: InvoiceParty;
  lines: InvoiceLineItem[];
  totals: {
    lineTotalNet: number;
    taxBasisTotal: number;
    taxTotal: number;
    grandTotal: number;
    duePayableAmount: number;
  };
  paymentTerms?: string;
  rawXml?: string;
}

export interface ValidationReport {
  isValid: boolean;
  score: number; // 0 to 100
  complianceLevel: 'REJET_DGFiP' | 'CONFORME_AVEC_RESERVES' | 'TOTALEMENT_CONFORME';
  fileName: string;
  fileType: 'PDF_A3' | 'XML';
  profileDetected: FacturXProfile;
  invoiceData: InvoiceData | null;
  issues: ValidationIssue[];
  stats: {
    errorsCount: number;
    warningsCount: number;
    infoCount: number;
    autoFixableCount: number;
  };
  validatedAt: string;
}
