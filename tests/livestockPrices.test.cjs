const { test } = require('node:test');
const assert = require('node:assert/strict');

test('livestock feed returns dated milk and meat prices with correct units', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    text: async () => [
      'date,admin1,admin2,market,latitude,longitude,commodity,unit,pricetype,currency,price',
      '2026-10-15,North,Musanze,Musanze Market,-1.5,29.6,Milk,L,Retail,RWF,500',
      '2026-10-15,North,Musanze,Musanze Market,-1.5,29.6,Meat (goat),KG,Retail,RWF,3200',
      '2026-10-15,North,Musanze,Musanze Market,-1.5,29.6,Milk,KG,Retail,RWF,9999',
    ].join('\n'),
  });
  try {
    const { getLivestockPrices } = require('../ussd-backend/marketPrices');
    const { products } = await getLivestockPrices('Musanze');
    assert.equal(products.find(p => p.id === 'milk').refPrice, 500);
    assert.equal(products.find(p => p.id === 'milk').unit, 'L');
    assert.equal(products.find(p => p.id === 'goat_meat').month, '2026-10');
  } finally { global.fetch = originalFetch; }
});
