import { describe, it, expect } from 'vitest';
import { validateSiren, validateSiret, validateFrenchVat, generateFrenchVat, verifyLuhn } from '../lib/facturx/validators/luhn';
import { validateFileHeader, sanitizeXmlString } from '../lib/security/sanitize';
import { parseFacturXXml } from '../lib/facturx/parser';
import { validateInvoice } from '../lib/facturx/validator';
import { repairInvoiceData } from '../lib/facturx/repair';
import { validatePeppolParticipant, validateChorusProRequirements } from '../lib/facturx/validators/connectors';

describe('SIREN, SIRET and French VAT Validators', () => {
  it('validates correct SIREN via Luhn algorithm', () => {
    // Known valid French SIREN: 732 829 320
    expect(verifyLuhn('732829320')).toBe(true);
    const res = validateSiren('732829320');
    expect(res.valid).toBe(true);

    // Invalid SIREN
    const invalid = validateSiren('123456789');
    expect(invalid.valid).toBe(false);
  });

  it('validates French SIRET (14 digits)', () => {
    // Valid SIRET
    const validSiret = '73282932000074';
    expect(validateSiret(validSiret).valid).toBe(true);

    // Invalid SIRET length
    expect(validateSiret('732829320').valid).toBe(false);
  });

  it('validates French VAT and computes modulo 97 keys', () => {
    // For SIREN 732829320: Key = [12 + 3 * (732829320 % 97)] % 97
    // 732829320 % 97 = 43 -> 12 + 3 * 43 = 141 -> 141 % 97 = 44 -> FR44732829320
    const computedVat = generateFrenchVat('732829320');
    expect(computedVat).toBe('FR44732829320');

    const validCheck = validateFrenchVat('FR44732829320');
    expect(validCheck.valid).toBe(true);

    const invalidKey = validateFrenchVat('FR00732829320');
    expect(invalidKey.valid).toBe(false);
    expect(invalidKey.reason).toContain('Clé de TVA invalide');
  });
});

describe('Security and Anti-XXE Sanitization', () => {
  it('blocks XML with external DTD and ENTITY injection attempts', () => {
    const maliciousXml = Buffer.from(`<?xml version="1.0"?>
      <!DOCTYPE foo [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
      <rsm:CrossIndustryInvoice>&xxe;</rsm:CrossIndustryInvoice>`);

    const check = validateFileHeader(maliciousXml);
    expect(check.valid).toBe(false);
    expect(check.error).toContain('Injection XXE');
  });

  it('accepts legitimate XML CrossIndustryInvoice', () => {
    const validXml = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
      <rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100">
      </rsm:CrossIndustryInvoice>`);

    const check = validateFileHeader(validXml);
    expect(check.valid).toBe(true);
    expect(check.type).toBe('XML');
  });

  it('sanitizes XML strings by stripping DOCTYPE and ENTITY definitions', () => {
    const dirty = '<!DOCTYPE test [<!ENTITY test "val">]><Invoice><ID>123</ID></Invoice>';
    const cleaned = sanitizeXmlString(dirty);
    expect(cleaned).not.toContain('DOCTYPE');
    expect(cleaned).toContain('<Invoice><ID>123</ID></Invoice>');
  });
});

describe('Factur-X Parsing, Validation & Auto-Repair', () => {
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
  <rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
    <rsm:ExchangedDocumentContext>
      <ram:GuidelineSpecifiedDocumentContextParameter>
        <ram:ID>urn:cen.eu:en16931:2017</ram:ID>
      </ram:GuidelineSpecifiedDocumentContextParameter>
    </rsm:ExchangedDocumentContext>
    <rsm:ExchangedDocument>
      <ram:ID>FAC-2026-001</ram:ID>
      <ram:IssueDateTime>
        <udt:DateTimeString format="102">20261128</udt:DateTimeString>
      </ram:IssueDateTime>
    </rsm:ExchangedDocument>
    <rsm:SupplyChainTradeTransaction>
      <ram:ApplicableHeaderTradeAgreement>
        <ram:SellerTradeParty>
          <ram:Name>Fournisseur Expert SAS</ram:Name>
          <ram:SpecifiedLegalOrganization>
            <ram:ID schemeID="0009">73282932000074</ram:ID>
          </ram:SpecifiedLegalOrganization>
          <ram:PostalTradeAddress>
            <ram:PostcodeCode>75008</ram:PostcodeCode>
            <ram:CityName>Paris</ram:CityName>
            <ram:CountryID>FR</ram:CountryID>
          </ram:PostalTradeAddress>
          <!-- Fausse clé de TVA pour tester la détection -->
          <ram:SpecifiedTaxRegistration>
            <ram:ID schemeID="VA">FR11732829320</ram:ID>
          </ram:SpecifiedTaxRegistration>
        </ram:SellerTradeParty>
        <ram:BuyerTradeParty>
          <ram:Name>Client SAS</ram:Name>
          <ram:PostalTradeAddress>
            <ram:CountryID>FR</ram:CountryID>
          </ram:PostalTradeAddress>
        </ram:BuyerTradeParty>
      </ram:ApplicableHeaderTradeAgreement>
      <ram:ApplicableHeaderTradeSettlement>
        <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
        <!-- Mauvais totaux pour tester l'erreur arithmétique -->
        <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
          <ram:LineTotalAmount>500.00</ram:LineTotalAmount>
          <ram:TaxBasisTotalAmount>500.00</ram:TaxBasisTotalAmount>
          <ram:TaxTotalAmount currencyID="EUR">50.00</ram:TaxTotalAmount>
          <ram:GrandTotalAmount>999.00</ram:GrandTotalAmount>
        </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
      </ram:ApplicableHeaderTradeSettlement>
      <ram:IncludedSupplyChainTradeLineItem>
        <ram:AssociatedDocumentLineDocument><ram:LineID>1</ram:LineID></ram:AssociatedDocumentLineDocument>
        <ram:SpecifiedTradeProduct><ram:Name>Prestation Dev</ram:Name></ram:SpecifiedTradeProduct>
        <ram:SpecifiedLineTradeAgreement>
          <ram:NetPriceProductTradePrice><ram:ChargeAmount>250.00</ram:ChargeAmount></ram:NetPriceProductTradePrice>
        </ram:SpecifiedLineTradeAgreement>
        <ram:SpecifiedLineTradeDelivery>
          <ram:BilledQuantity unitCode="C62">2</ram:BilledQuantity>
        </ram:SpecifiedLineTradeDelivery>
        <ram:SpecifiedLineTradeSettlement>
          <ram:ApplicableTradeTax><ram:RateApplicablePercent>20.00</ram:RateApplicablePercent></ram:ApplicableTradeTax>
          <ram:SpecifiedTradeSettlementLineMonetarySummation>
            <ram:LineTotalAmount>500.00</ram:LineTotalAmount>
          </ram:SpecifiedTradeSettlementLineMonetarySummation>
        </ram:SpecifiedLineTradeSettlement>
      </ram:IncludedSupplyChainTradeLineItem>
    </rsm:SupplyChainTradeTransaction>
  </rsm:CrossIndustryInvoice>`;

  it('correctly parses invoice details', () => {
    const data = parseFacturXXml(sampleXml);
    expect(data.invoiceNumber).toBe('FAC-2026-001');
    expect(data.issueDate).toBe('2026-11-28');
    expect(data.seller.name).toBe('Fournisseur Expert SAS');
    expect(data.seller.siret).toBe('73282932000074');
    expect(data.lines.length).toBe(1);
    expect(data.lines[0]?.quantity).toBe(2);
    expect(data.lines[0]?.unitPrice).toBe(250);
  });

  it('detects invalid VAT key and arithmetic mismatch', () => {
    const data = parseFacturXXml(sampleXml);
    const report = validateInvoice(data, 'test.xml', 'XML');

    expect(report.isValid).toBe(false);
    expect(report.complianceLevel).toBe('REJET_DGFiP');

    const vatIssue = report.issues.find((i) => i.id === 'INVALID_SELLER_VAT');
    expect(vatIssue).toBeDefined();

    const grandTotalIssue = report.issues.find((i) => i.id === 'ARITHMETIC_GRAND_TOTAL_MISMATCH');
    expect(grandTotalIssue).toBeDefined();
  });

  it('auto-repairs invoice data deterministically', () => {
    const data = parseFacturXXml(sampleXml);
    const { repaired, repairsApplied } = repairInvoiceData(data);

    // VAT should be corrected to FR44732829320
    expect(repaired.seller.vatNumber).toBe('FR44732829320');

    // Tax should be 20% of 500 = 100
    expect(repaired.totals.taxTotal).toBe(100);

    // Grand total should be 500 + 100 = 600
    expect(repaired.totals.grandTotal).toBe(600);
    expect(repairsApplied.length).toBeGreaterThan(0);

    // Validating repaired invoice should now pass without errors
    const reportRepaired = validateInvoice(repaired, 'repaired.xml', 'XML');
    expect(reportRepaired.isValid).toBe(true);
    expect(reportRepaired.complianceLevel).toBe('TOTALEMENT_CONFORME');
  });

  it('validates Peppol participant scheme and directory formatting', () => {
    // Valid French SIREN in Peppol
    const validPeppol = validatePeppolParticipant('0009:732829320');
    expect(validPeppol.valid).toBe(true);
    expect(validPeppol.peppolId).toBe('iso6523-actorid-upis::0009:732829320');
    expect(validPeppol.directoryUrl).toContain('directory.peppol.eu');

    // Invalid SIREN in Peppol
    const invalidPeppol = validatePeppolParticipant('0009:123456789');
    expect(invalidPeppol.valid).toBe(false);

    // Chorus Pro validation on public sector invoice missing SIRET
    const publicInvoice: any = {
      buyer: { name: 'Mairie de Toulouse', country: 'FR' },
      lines: [],
      totals: {},
    };
    const chorusIssues = validateChorusProRequirements(publicInvoice);
    expect(chorusIssues.some((i: any) => i.id === 'CHORUS_PRO_MISSING_SIRET')).toBe(true);
  });
});
