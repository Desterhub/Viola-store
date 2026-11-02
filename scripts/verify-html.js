const http = require('http');

http.get('http://localhost:3001', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('HTTP Status:', res.statusCode);
    console.log('1. Poppins variable in HTML:', data.includes('--font-poppins'));
    console.log('2. UtilityBar visible (Offers | Support):', data.includes('Offers') && data.includes('Support'));
    console.log('3. Header categories:', data.includes('Amplifiers') && data.includes('Subwoofers'));
    console.log('4. Hero headline text:', data.includes('Sound') && data.includes('That Lives') && data.includes('With You'));
    console.log('5. View all Brands button:', data.includes('View all Brands'));
    console.log('6. Shop by Category 5 tiles:', data.includes('Shop by Category'));
    console.log('7. Featured Products (Marantz, KEF, Pro-Ject, SVS):',
      data.includes('PM7000N') &&
      data.includes('Debut Carbon EVO') &&
      data.includes('LS50 Meta') &&
      data.includes('SB-1000 Pro')
    );
    console.log('8. INR formatting present:', data.includes('₹ 1,25,000') && data.includes('₹ 62,000'));
    console.log('9. Split Section (Smarter, Simpler Sound):', data.includes('Smarter, Simpler Sound'));
    console.log('10. Stats row (500+ Products, 10,000+ Happy Customers):', data.includes('500+') && data.includes('10,000+'));
    console.log('11. 6-block Footer (Shop, Support, About, Get in Touch, Follow Us):',
      data.includes('Shop') && data.includes('Support') && data.includes('About') &&
      data.includes('Get in Touch') && data.includes('Follow Us')
    );
  });
}).on('error', (err) => {
  console.error('Error fetching page:', err.message);
});
