async function testRepair() {
  const payload = {
    invoiceData: {
      issueDate: 20261128,
      seller: { country: 'FR', siren: 843234567, vatNumber: 'FR99843234567' },
      buyer: { country: 'FR' },
      lines: [
        { id: 1, description: 'Prestation Test', quantity: 2, unitPrice: 250, lineTotalNet: 600, vatRate: 20 },
      ],
      totals: { lineTotalNet: 600, taxBasisTotal: 600, taxTotal: 80, grandTotal: 750, duePayableAmount: 750 },
    },
  };

  const res = await fetch('https://facturx-guard.vercel.app/api/repair', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  console.log('REPAIR STATUS:', res.status);
  const text = await res.text();
  console.log('REPAIR BODY:', text.slice(0, 400));
}

testRepair();
