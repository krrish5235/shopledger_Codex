'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const scenarios = [
  {
    name: 'order #1001: mixed 18% and 5% HSN items, no coupon',
    coupon: '',
    items: [
      { id: 8, name: 'Assam CTC Masala Chai', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 140, qty: 2 },
      { id: 2, name: 'Unpolished Toor Dal', sku: 'GRN-002', hsn: '0713', gstRate: 5, price: 165, qty: 2 }
    ],
    invoiceFigures: { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9 },
    invoiceLineRates: [18, 5],
    checkoutFigures: { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  },
  {
    name: 'order #1002: SAVE10 on rice and sunflower oil',
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Indrayani Basmati Rice', sku: 'GRN-001', hsn: '1006', gstRate: 5, price: 640, qty: 1 },
      { id: 4, name: 'Cold-Pressed Sunflower Oil', sku: 'OIL-001', hsn: '1512', gstRate: 5, price: 190, qty: 2 }
    ],
    invoiceFigures: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
    invoiceLineRates: [5, 5],
    checkoutFigures: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  },
  {
    name: 'order #1004: SAVE10 on ₹2,240 subtotal',
    coupon: 'SAVE10',
    items: [
      { id: 5, name: 'Cold-Pressed Groundnut Oil', sku: 'OIL-002', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }
    ],
    invoiceFigures: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    invoiceLineRates: [5],
    checkoutFigures: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  },
  {
    name: 'order #1008: all 18% HSN items, no coupon',
    coupon: '',
    items: [
      { id: 8, name: 'Assam CTC Masala Chai', sku: 'BEV-001', hsn: '0902', gstRate: 18, price: 140, qty: 1 },
      { id: 12, name: 'Kokum Sherbet Concentrate', sku: 'BEV-003', hsn: '2106', gstRate: 18, price: 180, qty: 2 }
    ],
    invoiceFigures: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    invoiceLineRates: [18, 18],
    checkoutFigures: { subtotal: 500, discount: 0, tax: 90, total: 590 }
  }
];

for (const scenario of scenarios) {
  test(`CURRENT BEHAVIOUR: ${scenario.name}`, () => {
    const order = { items: scenario.items, coupon: scenario.coupon };
    const invoiceResult = invoice.computeInvoiceFigures(order);
    const checkoutResult = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual(
      Object.fromEntries(Object.keys(scenario.invoiceFigures).map(key => [key, invoiceResult[key]])),
      scenario.invoiceFigures
    );
    assert.deepEqual(invoiceResult.rows.map(row => row.gstPercent), scenario.invoiceLineRates);
    assert.deepEqual(
      Object.fromEntries(Object.keys(scenario.checkoutFigures).map(key => [key, checkoutResult[key]])),
      scenario.checkoutFigures
    );
  });
}


test('invoice figures match checkout figures for representative orders', async t => {
  for (const scenario of scenarios) {
    await t.test(scenario.name, () => {
      const invoiceResult = invoice.computeInvoiceFigures({
        items: scenario.items,
        coupon: scenario.coupon
      });
      const checkoutResult = pricing.computeTotals(scenario.items, scenario.coupon);
      const figureKeys = ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total'];

      assert.deepEqual(
        Object.fromEntries(figureKeys.map(key => [key, invoiceResult[key]])),
        Object.fromEntries(figureKeys.map(key => [key, checkoutResult[key]]))
      );
      assert.deepEqual(
        invoiceResult.rows.map(row => ({ gstPercent: row.gstPercent, tax: row.lineTax })),
        checkoutResult.lines.map(line => ({ gstPercent: line.gstPercent, tax: line.tax }))
      );
    });
  }
});
