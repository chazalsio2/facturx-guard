async function checkInvoicesForUser(email) {
  const loginRes = await fetch('https://facturx-guard.vercel.app/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Facturx2026!' }),
  });
  const cookieHeader = loginRes.headers.get('set-cookie')?.split(';')[0];
  console.log('Logged in as:', email);

  const invRes = await fetch('https://facturx-guard.vercel.app/api/invoices', {
    headers: { Cookie: cookieHeader },
  });
  console.log('Invoices response:', await invRes.json());
}

async function main() {
  await checkInvoicesForUser('comptabilite@biopharm-france.com');
  await checkInvoicesForUser('finance@novatech-cloud.io');
}
main();
