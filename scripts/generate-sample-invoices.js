const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

const OUT_DIR = path.join(__dirname, '..', 'factures_de_test');
const PUBLIC_OUT_DIR = path.join(__dirname, '..', 'public', 'factures_de_test');
const BRAIN_OUT_DIR = path.join('C:', 'Users', 'ghoul', '.gemini', 'antigravity-cli', 'brain', '43eb1ff5-f050-408c-89d3-77ac92a2b6fa', 'factures_de_test');

[OUT_DIR, PUBLIC_OUT_DIR, BRAIN_OUT_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function createFacturxXml({ invoiceId, sellerName, sellerSiren, sellerVat, buyerName, buyerSiren, totalHt, tvaRate = 0.20, withRoundingError = false }) {
  let tvaAmount = Math.round(totalHt * tvaRate * 100) / 100;
  if (withRoundingError) {
    tvaAmount += 0.50; // Add 50 cents mismatch to trigger auto-repair
  }
  const grandTotal = Math.round((totalHt + tvaAmount) * 100) / 100;

  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice
  xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:en16931</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${invoiceId}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">20261128</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${sellerName}</ram:Name>
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0009">${sellerSiren}00014</ram:ID>
        </ram:SpecifiedLegalOrganization>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>75008</ram:PostcodeCode>
          <ram:LineOne>12 Boulevard Haussmann</ram:LineOne>
          <ram:CityName>Paris</ram:CityName>
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${sellerVat}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${buyerName}</ram:Name>
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0009">${buyerSiren}00028</ram:ID>
        </ram:SpecifiedLegalOrganization>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>69002</ram:PostcodeCode>
          <ram:LineOne>45 Rue de la République</ram:LineOne>
          <ram:CityName>Lyon</ram:CityName>
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">FR77${buyerSiren}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery />
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${tvaAmount.toFixed(2)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>
        <ram:BasisAmount>${totalHt.toFixed(2)}</ram:BasisAmount>
        <ram:CategoryCode>S</ram:CategoryCode>
        <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${totalHt.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${totalHt.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="EUR">${tvaAmount.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${grandTotal.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${grandTotal.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>1</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>Prestation de services professionnels</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${totalHt.toFixed(2)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="C62">1</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>20.00</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${totalHt.toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}

async function createHybridPdf(fileName, invoiceId, seller, buyer, totalHt, xmlString) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  page.drawText('FACTURE PROFESSIONNELLE FACTUR-X', { x: 50, y: 780, size: 16, font: fontBold, color: rgb(0.06, 0.72, 0.5) });
  page.drawText(`Numéro : ${invoiceId}  |  Date : 28/11/2026`, { x: 50, y: 755, size: 10, font: fontRegular, color: rgb(0.3, 0.3, 0.3) });

  page.drawText('Émetteur :', { x: 50, y: 710, size: 11, font: fontBold });
  page.drawText(`${seller.name}\nSIREN : ${seller.siren}\nTVA : ${seller.vat}`, { x: 50, y: 690, size: 10, font: fontRegular, lineHeight: 14 });

  page.drawText('Destinataire :', { x: 320, y: 710, size: 11, font: fontBold });
  page.drawText(`${buyer.name}\nSIREN : ${buyer.siren}`, { x: 320, y: 690, size: 10, font: fontRegular, lineHeight: 14 });

  page.drawRectangle({ x: 50, y: 560, width: 495, height: 80, color: rgb(0.96, 0.98, 0.97), borderColor: rgb(0.85, 0.9, 0.88), borderWidth: 1 });
  page.drawText('Description des prestations', { x: 65, y: 620, size: 10, font: fontBold });
  page.drawText('Mission de conseil et ingénierie de conformité Factur-X 2026', { x: 65, y: 600, size: 10, font: fontRegular });

  const tva = totalHt * 0.2;
  const ttc = totalHt + tva;
  page.drawText(`Total HT : ${totalHt.toFixed(2)} €`, { x: 380, y: 530, size: 10, font: fontRegular });
  page.drawText(`TVA (20%) : ${tva.toFixed(2)} €`, { x: 380, y: 510, size: 10, font: fontRegular });
  page.drawText(`Total TTC : ${ttc.toFixed(2)} €`, { x: 380, y: 485, size: 12, font: fontBold, color: rgb(0.06, 0.72, 0.5) });

  page.drawText('Ce document PDF/A-3 embarque le fichier structuré factur-x.xml conformément à la norme EN 16931.', {
    x: 50,
    y: 80,
    size: 8,
    font: fontRegular,
    color: rgb(0.5, 0.5, 0.5),
  });

  // Attach XML
  await pdfDoc.attach(Buffer.from(xmlString, 'utf-8'), 'factur-x.xml', {
    mimeType: 'text/xml',
    description: 'Factur-X Invoicing XML conforming to EN16931',
    creationDate: new Date(),
    modificationDate: new Date(),
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

async function main() {
  console.log('Generating sample invoices...');

  // 1. Facture 1 : Cabinet Dupont (Conforme 100%)
  const xml1 = createFacturxXml({
    invoiceId: 'FA-2026-DUPONT-01',
    sellerName: 'Cabinet Dupont & Associés',
    sellerSiren: '732829320',
    sellerVat: 'FR44732829320',
    buyerName: 'Alpha Holding SAS',
    buyerSiren: '524956789',
    totalHt: 4800.0,
  });

  // 2. Facture 2 : BioPharm Santé (Conforme 100%)
  const xml2 = createFacturxXml({
    invoiceId: 'FAC-BIOPHARM-4091',
    sellerName: 'BioPharm Santé France',
    sellerSiren: '843234567',
    sellerVat: 'FR43843234567',
    buyerName: 'Clinique Parc Monceau',
    buyerSiren: '524956789',
    totalHt: 2340.5,
  });

  // 3. Facture 3 : NovaTech SaaS (Conforme 100%)
  const xml3 = createFacturxXml({
    invoiceId: 'INV-2026-NOVATECH-88',
    sellerName: 'NovaTech Cloud Solutions',
    sellerSiren: '918273645',
    sellerVat: 'FR77918273645',
    buyerName: 'FinTech Bank Europe',
    buyerSiren: '524956789',
    totalHt: 7890.0,
  });

  // 4. Facture 4 : Facture avec Anomalie TVA (À réparer avec l'auto-réparation)
  const xml4 = createFacturxXml({
    invoiceId: 'FA-2026-ANOMALIE-TVA',
    sellerName: 'BTP Construction Occitanie',
    sellerSiren: '398712345',
    sellerVat: 'FR88398712345',
    buyerName: 'Mairie Métropole Régionale',
    buyerSiren: '524956789',
    totalHt: 10000.0,
    withRoundingError: true, // Triggers error
  });

  // 5. Facture 5 : Véritable PDF Hybride Factur-X
  const xml5 = createFacturxXml({
    invoiceId: 'FA-2026-PDF-HYBRIDE-05',
    sellerName: 'Groupe Logistique & Fret Express',
    sellerSiren: '423876541',
    sellerVat: 'FR55423876541',
    buyerName: 'Import Export Maritime SARL',
    buyerSiren: '524956789',
    totalHt: 6500.0,
  });

  const pdf5 = await createHybridPdf(
    '05_Facture_Logistique_Hybride_FacturX.pdf',
    'FA-2026-PDF-HYBRIDE-05',
    { name: 'Groupe Logistique & Fret Express', siren: '423876541', vat: 'FR55423876541' },
    { name: 'Import Export Maritime SARL', siren: '524956789' },
    6500.0,
    xml5
  );

  const files = [
    { name: '01_Facture_Cabinet_Dupont_Conforme.xml', content: xml1 },
    { name: '02_Facture_BioPharm_Sante_Conforme.xml', content: xml2 },
    { name: '03_Facture_NovaTech_SaaS_Conforme.xml', content: xml3 },
    { name: '04_Facture_Anomalie_TVA_A_Reparer.xml', content: xml4 },
    { name: '05_Facture_Logistique_Hybride_FacturX.pdf', content: pdf5 },
  ];

  for (const f of files) {
    [OUT_DIR, PUBLIC_OUT_DIR, BRAIN_OUT_DIR].forEach((dir) => {
      const p = path.join(dir, f.name);
      fs.writeFileSync(p, f.content);
    });
    console.log(`Saved: ${f.name}`);
  }

  console.log('All sample files generated successfully.');
}

main().catch(console.error);
