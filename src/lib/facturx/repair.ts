import { PDFDocument } from 'pdf-lib';
import { InvoiceData } from './types';
import { generateFrenchVat, validateSiren } from './validators/luhn';

/**
 * Deterministically repair common Factur-X compliance defects
 */
export function repairInvoiceData(invoice: InvoiceData): {
  repaired: InvoiceData;
  repairsApplied: string[];
} {
  const repairsApplied: string[] = [];
  const repaired: InvoiceData = JSON.parse(JSON.stringify(invoice));

  // 1. Repair French Seller VAT from valid SIREN if missing or erroneous
  if (repaired.seller.country === 'FR' && repaired.seller.siren) {
    const sirenValid = validateSiren(repaired.seller.siren).valid;
    if (sirenValid) {
      const properVat = generateFrenchVat(repaired.seller.siren);
      if (repaired.seller.vatNumber !== properVat) {
        repaired.seller.vatNumber = properVat;
        repairsApplied.push(`TVA vendeur corrigée vers ${properVat} (Clé calculée modulo 97).`);
      }
    }
  }

  // 2. Repair Line totals
  let calculatedLineNet = 0;
  let calculatedTax = 0;

  for (const line of repaired.lines) {
    const expectedLineNet = +(line.quantity * line.unitPrice).toFixed(2);
    if (Math.abs(expectedLineNet - line.lineTotalNet) > 0.01) {
      line.lineTotalNet = expectedLineNet;
      repairsApplied.push(`Ligne "${line.description}" réalignée à ${expectedLineNet.toFixed(2)} €.`);
    }
    calculatedLineNet += line.lineTotalNet;
    calculatedTax += +(line.lineTotalNet * (line.vatRate / 100)).toFixed(2);
  }

  calculatedLineNet = +calculatedLineNet.toFixed(2);
  calculatedTax = +calculatedTax.toFixed(2);
  const calculatedGrandTotal = +(calculatedLineNet + calculatedTax).toFixed(2);

  // 3. Balance Header Totals
  if (repaired.lines.length > 0) {
    if (Math.abs(repaired.totals.lineTotalNet - calculatedLineNet) > 0.01) {
      repaired.totals.lineTotalNet = calculatedLineNet;
      repaired.totals.taxBasisTotal = calculatedLineNet;
      repairsApplied.push(`Total HT réaligné à la somme des lignes : ${calculatedLineNet.toFixed(2)} €.`);
    }
    if (Math.abs(repaired.totals.taxTotal - calculatedTax) > 0.01) {
      repaired.totals.taxTotal = calculatedTax;
      repairsApplied.push(`Total TVA recalculé : ${calculatedTax.toFixed(2)} €.`);
    }
  }

  if (Math.abs(repaired.totals.grandTotal - calculatedGrandTotal) > 0.01) {
    repaired.totals.grandTotal = calculatedGrandTotal;
    repaired.totals.duePayableAmount = calculatedGrandTotal;
    repairsApplied.push(`Total TTC rééquilibré : ${calculatedGrandTotal.toFixed(2)} €.`);
  }

  return { repaired, repairsApplied };
}

/**
 * Generate standard compliant Factur-X CrossIndustryInvoice XML (EN 16931 profile)
 */
export function generateFacturXXml(invoice: InvoiceData): string {
  const issueDateCompact = String(invoice.issueDate || '').replace(/-/g, '');
  const dueDateCompact = invoice.dueDate ? String(invoice.dueDate).replace(/-/g, '') : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice
  xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(invoice.invoiceNumber)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issueDateCompact}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${escapeXml(invoice.seller.name)}</ram:Name>
        ${
          invoice.seller.siret
            ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0009">${invoice.seller.siret}</ram:ID></ram:SpecifiedLegalOrganization>`
            : ''
        }
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${escapeXml(invoice.seller.postalCode || '')}</ram:PostcodeCode>
          <ram:LineOne>${escapeXml(invoice.seller.addressLine || '')}</ram:LineOne>
          <ram:CityName>${escapeXml(invoice.seller.city || '')}</ram:CityName>
          <ram:CountryID>${escapeXml(invoice.seller.country || 'FR')}</ram:CountryID>
        </ram:PostalTradeAddress>
        ${
          invoice.seller.vatNumber
            ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${escapeXml(invoice.seller.vatNumber)}</ram:ID></ram:SpecifiedTaxRegistration>`
            : ''
        }
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${escapeXml(invoice.buyer.name)}</ram:Name>
        ${
          invoice.buyer.siret
            ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0009">${invoice.buyer.siret}</ram:ID></ram:SpecifiedLegalOrganization>`
            : ''
        }
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${escapeXml(invoice.buyer.postalCode || '')}</ram:PostcodeCode>
          <ram:LineOne>${escapeXml(invoice.buyer.addressLine || '')}</ram:LineOne>
          <ram:CityName>${escapeXml(invoice.buyer.city || '')}</ram:CityName>
          <ram:CountryID>${escapeXml(invoice.buyer.country || 'FR')}</ram:CountryID>
        </ram:PostalTradeAddress>
        ${
          invoice.buyer.vatNumber
            ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${escapeXml(invoice.buyer.vatNumber)}</ram:ID></ram:SpecifiedTaxRegistration>`
            : ''
        }
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery />
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>${invoice.currency}</ram:InvoiceCurrencyCode>
      ${
        dueDateCompact
          ? `<ram:SpecifiedTradePaymentTerms>
              <ram:DueDateDateTime>
                <udt:DateTimeString format="102">${dueDateCompact}</udt:DateTimeString>
              </ram:DueDateDateTime>
            </ram:SpecifiedTradePaymentTerms>`
          : ''
      }
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${invoice.totals.lineTotalNet.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${invoice.totals.taxBasisTotal.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${invoice.currency}">${invoice.totals.taxTotal.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${invoice.totals.grandTotal.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${invoice.totals.duePayableAmount.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
    ${invoice.lines
      .map(
        (line, idx) => `
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>${line.id || idx + 1}</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${escapeXml(line.description)}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${line.unitPrice.toFixed(2)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="${line.unitCode || 'C62'}">${line.quantity}</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>${line.vatRate.toFixed(2)}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${line.lineTotalNet.toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`
      )
      .join('')}
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}

export async function attachXmlToPdf(pdfBuffer: Buffer, xmlString: string): Promise<Buffer> {
  const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  await pdfDoc.attach(Buffer.from(xmlString, 'utf-8'), 'factur-x.xml', {
    mimeType: 'text/xml',
    description: 'Factur-X Invoicing XML conforming to EN16931',
    creationDate: new Date(),
    modificationDate: new Date(),
  });
  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

function escapeXml(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
