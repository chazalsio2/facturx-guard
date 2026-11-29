async function testDashboardWithCookie() {
  const loginRes = await fetch('https://facturx-guard.vercel.app/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dupont@cabinet-expertise.fr',
      password: 'Facturx2026!',
    }),
  });
  const cookieHeader = loginRes.headers.get('set-cookie');
  console.log('Got cookie:', cookieHeader?.split(';')[0]);

  const dashRes = await fetch('https://facturx-guard.vercel.app/dashboard', {
    headers: {
      Cookie: cookieHeader?.split(';')[0] || '',
    },
    redirect: 'manual',
  });
  console.log('Dashboard response status:', dashRes.status);
  console.log('Dashboard location header (if redirect):', dashRes.headers.get('location'));
}
testDashboardWithCookie();
