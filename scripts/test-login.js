async function test() {
  try {
    const res = await fetch('https://facturx-guard.vercel.app/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'dupont@cabinet-expertise.fr',
        password: 'Facturx2026!',
      }),
    });
    console.log('STATUS:', res.status);
    console.log('HEADERS:', res.headers.raw ? res.headers.raw() : [...res.headers.entries()]);
    const text = await res.text();
    console.log('BODY:', text);
  } catch (err) {
    console.error('ERROR:', err);
  }
}
test();
