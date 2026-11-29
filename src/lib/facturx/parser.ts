import { XMLParser } from 'fast-xml-parser';
import { PDFDocument, PDFName, PDFDict, PDFArray, PDFStream } from 'pdf-lib';
import { FacturXProfile, InvoiceData, InvoiceLineItem, InvoiceParty } from './types';
import { sanitizeXmlString } from '../security/sanitize';

const PROFILE_URNS: Record<string, FacturXProfile> = {
  'urn:factur-x.eu:1p0:minimum': 'MINIMUM',
  'urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basicwl': 'BASIC_WL',
  'urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:basic': 'BASIC',
  'urn:cen.eu:en16931:2017': 'EN16931',
  'urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:extended': 'EXTENDED',
};

function extractNumeric(val: any, fallback = 0): number {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  if (typeof val === 'object') {
    const textVal = val['#text'] !== undefined ? val['#text'] : (val.ChargeAmount !== undefined ? val.ChargeAmount : val.LineTotalAmount);
    return extractNumeric(textVal, fallback);
  }
  const parsed = parseFloat(String(val).replace(/,/g, '.').replace(/[^\d.-]/g, ''));
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Extract embedded XML from a PDF file (Factur-X / ZUGFeRD)
 */
export async function extractXmlFromPdf(pdfBuffer: Buffer): Promise<{ xml: string; fileName: string } | null> {
  try {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const catalog = pdfDoc.catalog;
    const names = catalog.get(PDFName.of('Names'));

    if (!(names instanceof PDFDict)) {
      return null;
    }

    const embeddedFiles = names.get(PDFName.of('EmbeddedFiles'));
    if (!(embeddedFiles instanceof PDFDict)) {
      return null;
    }

    const namesArray = embeddedFiles.get(PDFName.of('Names'));
    if (!(namesArray instanceof PDFArray)) {
      return null;
    }

    // Iterate through embedded files
    for (let i = 0; i < namesArray.size(); i += 2) {
      const nameObj = namesArray.get(i);
      const fileSpecObj = namesArray.get(i + 1);

      const fileName = nameObj ? nameObj.toString().replace(/^\//, '') : '';
      if (
        fileName.toLowerCase().includes('factur-x.xml') ||
        fileName.toLowerCase().includes('zugferd-invoice.xml') ||
        fileName.toLowerCase().endsWith('.xml')
      ) {
        if (fileSpecObj instanceof PDFDict) {
          const ef = fileSpecObj.get(PDFName.of('EF'));
          if (ef instanceof PDFDict) {
            const f = ef.get(PDFName.of('F'));
            if (f instanceof PDFStream) {
              const xmlBytes = f.getContents();
              const xmlText = Buffer.from(xmlBytes).toString('utf-8');
              return { xml: xmlText, fileName };
            }
          }
        }
      }
    }

    return null;
  } catch (err) {
    return null;
  }
}

/**
 * Parse Factur-X CrossIndustryInvoice XML into structured InvoiceData
 */
export function parseFacturXXml(rawXml: string): InvoiceData {
  const sanitized = sanitizeXmlString(rawXml);

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true, // Simplifies navigating rsm:, ram:, qdt: namespaces
    parseTagValue: true,
    trimValues: true,
  });

  const parsed = parser.parse(sanitized);
  const root = parsed.CrossIndustryInvoice || parsed.Invoice || parsed;

  const context = root.ExchangedDocumentContext || {};
  const header = root.ExchangedDocument || {};
  const transaction = root.SupplyChainTradeTransaction || {};
  const tradeAgreement = transaction.ApplicableHeaderTradeAgreement || {};
  const tradeDelivery = transaction.ApplicableHeaderTradeDelivery || {};
  const tradeSettlement = transaction.ApplicableHeaderTradeSettlement || {};

  // Profile resolution
  const rawProfileUrn =
    context.GuidelineSpecifiedDocumentContextParameter?.ID || '';
  let profile: FacturXProfile = 'EN16931';
  for (const [urn, p] of Object.entries(PROFILE_URNS)) {
    if (rawProfileUrn.toLowerCase().includes(urn.toLowerCase())) {
      profile = p;
      break;
    }
  }

  // Invoice Number & Date
  const invoiceNumber = String(header.ID || '');
  const rawIssueDate =
    header.IssueDateTime?.DateTimeString || header.IssueDateTime || '';
  const issueDate = formatInvoiceDate(rawIssueDate);

  // Currency
  const currency =
    tradeSettlement.InvoiceCurrencyCode ||
    tradeSettlement.TaxCurrencyCode ||
    'EUR';

  // Parties
  const sellerParty = tradeAgreement.SellerTradeParty || {};
  const buyerParty = tradeAgreement.BuyerTradeParty || {};

  const seller: InvoiceParty = extractParty(sellerParty);
  const buyer: InvoiceParty = extractParty(buyerParty);

  // Monetary Totals
  const sumMonetary =
    tradeSettlement.SpecifiedTradeSettlementHeaderMonetarySummation || {};
  const lineTotalNet = extractNumeric(sumMonetary.LineTotalAmount, 0);
  const taxBasisTotal = extractNumeric(sumMonetary.TaxBasisTotalAmount, 0);
  const taxTotal = extractNumeric(sumMonetary.TaxTotalAmount, 0);
  const grandTotal = extractNumeric(sumMonetary.GrandTotalAmount, 0);
  const duePayableAmount = extractNumeric(
    sumMonetary.DuePayableAmount || sumMonetary.GrandTotalAmount,
    0
  );

  // Due Date
  const paymentTerms = tradeSettlement.SpecifiedTradePaymentTerms || {};
  const rawDueDate =
    paymentTerms.DueDateDateTime?.DateTimeString || paymentTerms.DueDateDateTime;
  const dueDate = rawDueDate ? formatInvoiceDate(rawDueDate) : undefined;

  // Lines
  const rawLines = transaction.IncludedSupplyChainTradeLineItem;
  const lines: InvoiceLineItem[] = [];

  if (rawLines) {
    const items = Array.isArray(rawLines) ? rawLines : [rawLines];
    for (const item of items) {
      const lineDoc = item.AssociatedDocumentLineDocument || {};
      const tradeAgreementLine = item.SpecifiedLineTradeAgreement || {};
      const tradeDeliveryLine = item.SpecifiedLineTradeDelivery || {};
      const tradeSettlementLine = item.SpecifiedLineTradeSettlement || {};
      const product = item.SpecifiedTradeProduct || {};

      const price = extractNumeric(
        tradeAgreementLine.NetPriceProductTradePrice?.ChargeAmount,
        0
      );
      const quantity = extractNumeric(tradeDeliveryLine.BilledQuantity, 1);
      const unitCode =
        tradeDeliveryLine.BilledQuantity?.['@_unitCode'] || 'C62';
      const vatRate = extractNumeric(
        tradeSettlementLine.ApplicableTradeTax?.RateApplicablePercent,
        20
      );
      const itemNet = extractNumeric(
        tradeSettlementLine.SpecifiedTradeSettlementLineMonetarySummation
          ?.LineTotalAmount,
        +(quantity * price).toFixed(2)
      );

      lines.push({
        id: String(lineDoc.LineID || lines.length + 1),
        description: product.Name || 'Article',
        quantity,
        unitCode,
        unitPrice: price,
        vatRate,
        lineTotalNet: itemNet,
      });
    }
  }

  return {
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    profile,
    rawProfileUrn,
    seller,
    buyer,
    lines,
    totals: {
      lineTotalNet,
      taxBasisTotal,
      taxTotal,
      grandTotal,
      duePayableAmount,
    },
    paymentTerms: paymentTerms.Description || undefined,
    rawXml: sanitized,
  };
}

function extractParty(rawParty: any): InvoiceParty {
  const name = rawParty.Name || '';
  const postal = rawParty.PostalTradeAddress || {};
  const taxId = rawParty.SpecifiedTaxRegistration;

  let vatNumber: string | undefined = undefined;
  if (taxId) {
    const taxList = Array.isArray(taxId) ? taxId : [taxId];
    for (const t of taxList) {
      if (t.ID?.['@_schemeID'] === 'VA' || String(t.ID || '').startsWith('FR')) {
        vatNumber = String(t.ID?.['#text'] || t.ID || '');
      }
    }
  }

  let siret: string | undefined = undefined;
  let siren: string | undefined = undefined;

  const legalId = rawParty.SpecifiedLegalOrganization?.ID;
  if (legalId) {
    const idVal = String(legalId?.['#text'] || legalId || '').replace(/\s+/g, '');
    if (idVal.length === 14) {
      siret = idVal;
      siren = idVal.slice(0, 9);
    } else if (idVal.length === 9) {
      siren = idVal;
    }
  }

  // Fallback to GlobalID
  if (!siren && rawParty.GlobalID) {
    const gid = String(rawParty.GlobalID?.['#text'] || rawParty.GlobalID || '').replace(/\s+/g, '');
    if (gid.length === 14) {
      siret = gid;
      siren = gid.slice(0, 9);
    } else if (gid.length === 9) {
      siren = gid;
    }
  }

  return {
    name,
    siren,
    siret,
    vatNumber,
    country: postal.CountryID || 'FR',
    addressLine: postal.LineOne || postal.StreetName || '',
    city: postal.CityName || '',
    postalCode: postal.PostcodeCode || '',
  };
}

function formatInvoiceDate(raw: any): string {
  if (!raw) return '';
  let val = raw;
  if (typeof val === 'object') {
    val = val['#text'] !== undefined ? val['#text'] : (val.DateTimeString ? (typeof val.DateTimeString === 'object' ? val.DateTimeString['#text'] : val.DateTimeString) : val);
  }
  const str = String(val).trim();
  // YYYYMMDD
  if (/^\d{8}$/.test(str)) {
    return `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}`;
  }
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return str;
}
