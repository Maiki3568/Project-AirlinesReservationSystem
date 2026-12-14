import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:5050';

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  let createdCode = '';

  try {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[placeholder*="alexchen"]', 'alexchen');
    await page.fill('input[type="password"]', 'Customer@123');
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });

    await page.goto(`${BASE_URL}/booking`, { waitUntil: 'networkidle' });

    const rangeCheckbox = page.locator('label:has-text("Search Date Range") input[type="checkbox"]');
    if ((await rangeCheckbox.count()) > 0 && !(await rangeCheckbox.isChecked())) {
      await rangeCheckbox.check();
    }

    await page.click('button:has-text("Search Flights")');

    const firstItinerary = page.locator('[role="button"][aria-pressed]').first();
    await firstItinerary.waitFor({ state: 'visible', timeout: 15000 });
    await firstItinerary.click();

    const blockBtn = page.locator('button:has-text("Block Free Hold")');
    await blockBtn.waitFor({ state: 'visible', timeout: 10000 });
    await blockBtn.click();

    await page.waitForTimeout(1000);
    if (!page.url().includes('/my-bookings')) {
      const myBookingsText = page.locator('text=Not Ticketed');
      if ((await myBookingsText.count()) === 0) {
        await page.goto(`${BASE_URL}/my-bookings`, { waitUntil: 'networkidle' });
      }
    }

    const notTicketed = page.locator('text=Not Ticketed').first();
    await notTicketed.waitFor({ state: 'visible', timeout: 15000 });

    const bodyTextHold = await page.locator('body').innerText();
    const blkMatch = bodyTextHold.match(/BLK-JT\d+/g);
    assert.ok(blkMatch && blkMatch.length > 0, 'Expected a BLK-JT hold code on My Bookings');
    createdCode = blkMatch[0];

    const holdCard = page.locator(`text=${createdCode}`).first().locator('xpath=ancestor::div[contains(@class,"card") or contains(@class,"rounded")]').first();
    const payNowBtn = page.locator('button:has-text("Pay Now")').first();
    await payNowBtn.waitFor({ state: 'visible', timeout: 10000 });

    const viewTicketBefore = holdCard.locator('button:has-text("View E-Ticket")');
    assert.equal(await viewTicketBefore.count(), 0, 'Held booking must NOT render View E-Ticket before payment');

    await payNowBtn.click();

    const nameInput = page.locator('input[placeholder="ALEXANDER CHEN"]');
    await nameInput.waitFor({ state: 'visible', timeout: 10000 });
    await nameInput.fill('ALEXANDER CHEN');
    await page.fill('input[placeholder="4242 4242 4242 4242"]', '4000 0000 0000 0002');
    await page.fill('input[placeholder="12/29"]', '12/29');
    await page.fill('input[placeholder="123"]', '123');
    await page.click('button[type="submit"]:has-text("Pay")');

    const alertBox = page.locator('[role="alert"]').filter({ hasText: /declined/i }).first();
    await alertBox.waitFor({ state: 'visible', timeout: 15000 });
    const alertText = await alertBox.innerText();
    assert.ok(
      alertText.includes('Card was declined by the issuing bank.'),
      `Expected decline message, got: ${alertText}`
    );

    const viewTicketAfterDecline = page.locator('button:has-text("View E-Ticket")').count();
    const stillUnpaid = await page.locator('text=Held (Unpaid)').count();
    assert.ok(stillUnpaid > 0, 'Booking must remain Held (Unpaid) after card decline');

    await page.fill('input[placeholder="4242 4242 4242 4242"]', '4242 4242 4242 4242');
    await page.click('button[type="submit"]:has-text("Pay")');

    const modalOrTicket = page.locator('text=176-').first();
    await modalOrTicket.waitFor({ state: 'visible', timeout: 15000 });

    const cnfMatch = (await page.locator('body').innerText()).match(/CNF-JT\d+/g);
    if (cnfMatch && cnfMatch.length > 0) {
      createdCode = cnfMatch[0];
    }

    const dialog = page.locator('[role="dialog"]').filter({ hasText: /Jetly Electronic Ticket/i }).first();
    if ((await dialog.count()) === 0) {
      const viewTicketBtn = page.locator('button:has-text("View E-Ticket")').first();
      await viewTicketBtn.waitFor({ state: 'visible', timeout: 10000 });
      await viewTicketBtn.click();
    }

    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    const dialogText = await dialog.innerText();
    assert.ok(/Jetly Electronic Ticket/i.test(dialogText), `Missing E-Ticket modal heading in: ${dialogText}`);
    assert.ok(/176-\d{10}/.test(dialogText), 'Missing 176-XXXXXXXXXX ticket number in E-Ticket modal');
    assert.ok(/\bPaid\b/i.test(dialogText), 'Missing Paid status in E-Ticket modal');

    console.log('E2E_PAYMENT_TEST_PASS', { createdCode, viewTicketBeforeDeclineCount: await viewTicketAfterDecline });
  } finally {
    if (createdCode) {
      try {
        const token = await page.evaluate(() => localStorage.getItem('token') || localStorage.getItem('jetly_token') || '');
        if (token) {
          const listRes = await fetch(`${API_URL}/api/reservations/my`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (listRes.ok) {
            const list = await listRes.json();
            const match = Array.isArray(list) ? list.find((r) => r.reservationCode === createdCode || r.blockingNumber === createdCode) : null;
            if (match?.id) {
              await fetch(`${API_URL}/api/reservations/${match.id}/cancel`, {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reason: 'E2E cleanup' })
              });
            }
          }
        }
      } catch {
      }
    }
    await browser.close();
  }
}

run().catch((err) => {
  console.error('E2E_PAYMENT_TEST_FAIL', err);
  process.exit(1);
});
