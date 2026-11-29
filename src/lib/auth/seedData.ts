import { User, SavedInvoice } from './db';

const SEED_PASSWORD_HASH =
  'a1b2c3d4e5f60718293a4b5c6d7e8f90:431547f98de9b67b2be9b80dfe3217d0c36d4a3d439bae51319212f9910f9b5061288221798befb484d187e2118cae1d797b8bf6ae43d68d29371f1dada7a0a4';

function buildFacturxXml(invoiceNumber: string, sellerName: string, sellerSiren: string, buyerName: string, totalHt: number, tvaRate: number = 0.20): string {
  const tvaAmount = Math.round(totalHt * tvaRate * 100) / 100;
  const grandTotal = Math.round((totalHt + tvaAmount) * 100) / 100;
  const issueDate = '20261128';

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
    <ram:ID>${invoiceNumber}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issueDate}</udt:DateTimeString>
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
          <ram:LineOne>25 Avenue des Champs-Élysées</ram:LineOne>
          <ram:CityName>Paris</ram:CityName>
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">FR44${sellerSiren}</ram:ID>
        </ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${buyerName}</ram:Name>
        <ram:SpecifiedLegalOrganization>
          <ram:ID schemeID="0009">52495678900024</ram:ID>
        </ram:SpecifiedLegalOrganization>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>69002</ram:PostcodeCode>
          <ram:LineOne>10 Rue Bellecour</ram:LineOne>
          <ram:CityName>Lyon</ram:CityName>
          <ram:CountryID>FR</ram:CountryID>
        </ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">FR77524956789</ram:ID>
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
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
}

export const SEED_USERS: User[] = [
  {
    id: 'user-admin-001',
    email: 'admin@facturx-guard.com',
    companyName: 'FacturX Guard HQ (Super-Admin)',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'CABINET',
    role: 'ADMIN',
    createdAt: '2026-10-01T08:00:00.000Z',
    auditsCount: 1540,
  },
  {
    id: 'user-seed-001',
    email: 'dupont@cabinet-expertise.fr',
    companyName: 'Cabinet Dupont & Associés',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'CABINET',
    createdAt: '2026-11-01T08:00:00.000Z',
    auditsCount: 142,
  },
  {
    id: 'user-seed-002',
    email: 'comptabilite@biopharm-france.com',
    companyName: 'BioPharm Santé France',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'PRO',
    createdAt: '2026-11-03T09:30:00.000Z',
    auditsCount: 56,
  },
  {
    id: 'user-seed-003',
    email: 'finance@novatech-cloud.io',
    companyName: 'NovaTech Cloud Solutions',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'PRO',
    createdAt: '2026-11-05T14:15:00.000Z',
    auditsCount: 89,
  },
  {
    id: 'user-seed-004',
    email: 'contact@menuiserie-dubois.fr',
    companyName: 'Menuiserie Artisanale Dubois',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'FREE',
    createdAt: '2026-11-10T10:00:00.000Z',
    auditsCount: 4,
  },
  {
    id: 'user-seed-005',
    email: 'direction@logistique-fret-express.fr',
    companyName: 'Groupe Logistique & Fret Express',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'CABINET',
    createdAt: '2026-11-12T16:45:00.000Z',
    auditsCount: 230,
  },
  {
    id: 'user-seed-006',
    email: 'facturation@btp-occitanie.fr',
    companyName: 'BTP Construction Occitanie',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'PRO',
    createdAt: '2026-11-15T11:20:00.000Z',
    auditsCount: 68,
  },
  {
    id: 'user-seed-007',
    email: 'gestion@brasseries-paris.fr',
    companyName: 'Restauration & Brasseries Parisiennes',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'FREE',
    createdAt: '2026-11-18T08:50:00.000Z',
    auditsCount: 2,
  },
  {
    id: 'user-seed-008',
    email: 'hello@pulse-creative.agency',
    companyName: 'Agence Pulse Creative Studio',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'FREE',
    createdAt: '2026-11-20T13:10:00.000Z',
    auditsCount: 7,
  },
  {
    id: 'user-seed-009',
    email: 'compta@terroirs-agri.fr',
    companyName: 'Société Agricole des Grands Terroirs',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'PRO',
    createdAt: '2026-11-22T09:00:00.000Z',
    auditsCount: 43,
  },
  {
    id: 'user-seed-010',
    email: 'contact@audit-fiscalite-med.fr',
    companyName: 'Audit & Fiscalité Méditerranée',
    passwordHash: SEED_PASSWORD_HASH,
    plan: 'CABINET',
    createdAt: '2026-11-25T15:30:00.000Z',
    auditsCount: 312,
  },
];

export const SEED_INVOICES: SavedInvoice[] = [
  // User 1 : Cabinet Dupont
  {
    id: 'inv-seed-001-a',
    userId: 'user-seed-001',
    fileName: 'FA-2026-DUPONT-01.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 5760.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FA-2026-DUPONT-01', 'Cabinet Dupont & Associés', '732829320', 'Client Alpha Holding SAS', 4800.0),
    createdAt: '2026-11-26T10:15:00.000Z',
  },
  {
    id: 'inv-seed-001-b',
    userId: 'user-seed-001',
    fileName: 'FA-2026-DUPONT-02.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 15000.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FA-2026-DUPONT-02', 'Cabinet Dupont & Associés', '732829320', 'Société Industrielle Lyonnaise', 12500.0),
    createdAt: '2026-11-27T14:40:00.000Z',
  },

  // User 2 : BioPharm Santé
  {
    id: 'inv-seed-002-a',
    userId: 'user-seed-002',
    fileName: 'FAC-BIOPHARM-4091.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 2808.6,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FAC-BIOPHARM-4091', 'BioPharm Santé France', '843234567', 'Clinique Parc Monceau', 2340.5),
    createdAt: '2026-11-25T11:00:00.000Z',
  },

  // User 3 : NovaTech Cloud
  {
    id: 'inv-seed-003-a',
    userId: 'user-seed-003',
    fileName: 'INV-2026-NOVATECH-88.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 9468.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('INV-2026-NOVATECH-88', 'NovaTech Cloud Solutions', '918273645', 'FinTech Bank Europe', 7890.0),
    createdAt: '2026-11-24T09:20:00.000Z',
  },
  {
    id: 'inv-seed-003-b',
    userId: 'user-seed-003',
    fileName: 'INV-2026-NOVATECH-89.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 18240.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('INV-2026-NOVATECH-89', 'NovaTech Cloud Solutions', '918273645', 'DataScale SAS', 15200.0),
    createdAt: '2026-11-28T16:00:00.000Z',
  },

  // User 4 : Artisan Menuiserie Dubois
  {
    id: 'inv-seed-004-a',
    userId: 'user-seed-004',
    fileName: 'DEVIS-FA-DUBOIS-042.xml',
    fileType: 'XML',
    score: 90,
    complianceLevel: 'PARTIELLEMENT_CONFORME',
    grandTotal: 3780.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('DEVIS-FA-DUBOIS-042', 'Menuiserie Artisanale Dubois', '512345678', 'Syndic Résidence Les Pins', 3150.0),
    createdAt: '2026-11-27T08:30:00.000Z',
  },

  // User 5 : Groupe Logistique & Fret Express
  {
    id: 'inv-seed-005-a',
    userId: 'user-seed-005',
    fileName: 'FRET-EXP-88901.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 10140.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FRET-EXP-88901', 'Groupe Logistique & Fret Express', '423876541', 'Plateforme Logistique Grand Est', 8450.0),
    createdAt: '2026-11-26T15:00:00.000Z',
  },
  {
    id: 'inv-seed-005-b',
    userId: 'user-seed-005',
    fileName: 'FRET-EXP-88902.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 4704.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FRET-EXP-88902', 'Groupe Logistique & Fret Express', '423876541', 'Import Export Maritime SARL', 3920.0),
    createdAt: '2026-11-28T11:45:00.000Z',
  },

  // User 6 : BTP Construction Occitanie
  {
    id: 'inv-seed-006-a',
    userId: 'user-seed-006',
    fileName: 'BTP-CHANTIER-LOT3.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 58200.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('BTP-CHANTIER-LOT3', 'BTP Construction Occitanie', '398712345', 'Mairie Métropole Régionale', 48500.0),
    createdAt: '2026-11-23T17:10:00.000Z',
  },

  // User 7 : Restauration & Brasseries Parisiennes
  {
    id: 'inv-seed-007-a',
    userId: 'user-seed-007',
    fileName: 'FA-BRASSERIE-NOV26.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 2184.48,
    currency: 'EUR',
    xmlContent: buildFacturxXml('FA-BRASSERIE-NOV26', 'Restauration & Brasseries Parisiennes', '801234567', 'Fournisseur Boissons & Vins', 1820.4),
    createdAt: '2026-11-27T19:30:00.000Z',
  },

  // User 8 : Agence Pulse Creative Studio
  {
    id: 'inv-seed-008-a',
    userId: 'user-seed-008',
    fileName: 'PULSE-2026-REFONTE.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 7440.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('PULSE-2026-REFONTE', 'Agence Pulse Creative Studio', '834567890', 'Boutique E-commerce Éco-responsable', 6200.0),
    createdAt: '2026-11-28T14:00:00.000Z',
  },

  // User 9 : Société Agricole des Grands Terroirs
  {
    id: 'inv-seed-009-a',
    userId: 'user-seed-009',
    fileName: 'AGRI-LOT-BLE-094.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 11520.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('AGRI-LOT-BLE-094', 'Société Agricole des Grands Terroirs', '775249567', 'Meunerie & Moulins de France', 9600.0),
    createdAt: '2026-11-26T07:45:00.000Z',
  },

  // User 10 : Audit & Fiscalité Méditerranée
  {
    id: 'inv-seed-010-a',
    userId: 'user-seed-010',
    fileName: 'CAC-MED-2026-AUDIT.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 21600.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('CAC-MED-2026-AUDIT', 'Audit & Fiscalité Méditerranée', '888777666', 'Groupe Hôtelier Côte d Azur', 18000.0),
    createdAt: '2026-11-27T12:00:00.000Z',
  },
  {
    id: 'inv-seed-010-b',
    userId: 'user-seed-010',
    fileName: 'CAC-MED-2026-CONSEIL.xml',
    fileType: 'XML',
    score: 100,
    complianceLevel: 'TOTALEMENT_CONFORME',
    grandTotal: 9000.0,
    currency: 'EUR',
    xmlContent: buildFacturxXml('CAC-MED-2026-CONSEIL', 'Audit & Fiscalité Méditerranée', '888777666', 'Laboratoire Cosmétique Bio', 7500.0),
    createdAt: '2026-11-28T16:30:00.000Z',
  },
];

export const SEED_FEEDBACKS = [
  {
    id: 'fb-001',
    userId: 'user-seed-001',
    userEmail: 'dupont@cabinet-expertise.fr',
    companyName: 'Cabinet Dupont & Associés',
    title: 'Connecteur direct Pennylane via API',
    category: 'FEATURE' as const,
    message: 'Serait-il possible d’ajouter un webhook pour importer directement les brouillards de factures depuis Pennylane sans devoir glisser les fichiers manuellement ?',
    status: 'EN_COURS' as const,
    createdAt: '2026-11-28T14:30:00.000Z',
  },
  {
    id: 'fb-002',
    userId: 'user-seed-006',
    userEmail: 'facturation@btp-occitanie.fr',
    companyName: 'BTP Construction Occitanie',
    title: 'Prise en compte des retenues de garantie BTP',
    category: 'AMELIORATION' as const,
    message: 'Dans le BTP nous avons souvent 5% de retenue de garantie légale. L’auto-réparation actuelle est top, mais ce serait génial si elle calculait automatiquement la ligne de retenue.',
    status: 'NOUVEAU' as const,
    createdAt: '2026-11-29T10:15:00.000Z',
  },
  {
    id: 'fb-003',
    userId: 'user-seed-003',
    userEmail: 'finance@novatech-cloud.io',
    companyName: 'NovaTech Cloud Solutions',
    title: 'Rapport d’audit certifié par lot en PDF consolidé',
    category: 'FEATURE' as const,
    message: 'L’export CSV du lot est super utile ! Un récapitulatif PDF d’audit global d’une page pour nos commissaires aux comptes serait un vrai plus.',
    status: 'VALIDE' as const,
    createdAt: '2026-11-27T16:00:00.000Z',
  },
];
