import { expect, Locator, Page, test } from '@playwright/test';

interface DragPayload {
  readonly files?: readonly { name: string; type: string; content: string }[];
  readonly data?: Readonly<Record<string, string>>;
}

async function dispatchDragEvent(
  page: Page,
  eventType: 'dragenter' | 'dragover' | 'dragleave' | 'drop',
  payload: DragPayload = {},
): Promise<void> {
  await page.evaluate(
    ({ type, files, data }) => {
      const dt = new DataTransfer();
      if (data) {
        for (const [format, value] of Object.entries(data)) {
          dt.setData(format, value);
        }
      }
      if (files) {
        for (const f of files) {
          dt.items.add(new File([f.content], f.name, { type: f.type }));
        }
      }
      const event = new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
      });
      document.body.dispatchEvent(event);
    },
    { type: eventType, files: payload.files, data: payload.data },
  );
}

async function dragElementToStagePoint(
  page: Page,
  pin: Locator,
  stage: Locator,
  nx: number,
  ny: number,
): Promise<void> {
  const pinBox = await pin.boundingBox();
  const stageBox = await stage.boundingBox();
  if (!pinBox || !stageBox) {
    throw new Error('Expected pin and stage bounding boxes to be visible');
  }

  const startX = pinBox.x + pinBox.width / 2;
  const startY = pinBox.y + pinBox.height / 2;
  const targetX = stageBox.x + stageBox.width * nx;
  const targetY = stageBox.y + stageBox.height * ny;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(targetX, targetY, { steps: 12 });
  await page.mouse.up();
}

test.describe('Drag & Drop workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.brand-name')).toHaveText('Color Commander');
    await expect(page.locator('.source-title')).toHaveText('Sample Design System');
  });

  test('shows and dismisses the global drop overlay, then analyzes a dropped CSS file', async ({
    page,
  }) => {
    const cssFile = {
      name: 'brand-theme.css',
      type: 'text/css',
      content: `
        :root {
          --brand-accent: #ff3366;
          --brand-teal: #00b894;
          --brand-ink: rgb(18, 24, 38);
        }
        .hero {
          background: var(--brand-accent);
          border-color: var(--brand-teal);
          color: var(--brand-ink);
        }
      `,
    };

    const overlay = page.locator('.drop-overlay');
    await dispatchDragEvent(page, 'dragenter', { files: [cssFile] });
    await dispatchDragEvent(page, 'dragover', { files: [cssFile] });
    await expect(overlay).toBeVisible();
    await expect(page.locator('.drop-card strong')).toHaveText('Drop to Analyze Colors');

    // Leaving the window dismisses the drop overlay cleanly
    await dispatchDragEvent(page, 'dragleave', { files: [cssFile] });
    await expect(overlay).toBeHidden();

    // Dragging back in and dropping extracts the stylesheet colors and custom properties
    await dispatchDragEvent(page, 'dragenter', { files: [cssFile] });
    await dispatchDragEvent(page, 'dragover', { files: [cssFile] });
    await expect(overlay).toBeVisible();

    await dispatchDragEvent(page, 'drop', { files: [cssFile] });
    await expect(overlay).toBeHidden();
    await expect(page.locator('.source-title')).toHaveText('brand-theme.css');
    await expect(page.locator('.meta-tag')).toHaveText('CSS');

    const cardHexes = page.locator('.color-card .meta-hex');
    await expect(cardHexes.filter({ hasText: '#ff3366' })).toHaveCount(1);
    await expect(cardHexes.filter({ hasText: '#00b894' })).toHaveCount(1);
    await expect(cardHexes.filter({ hasText: '#121826' })).toHaveCount(1);
    await expect(
      page.locator('.color-card .var-chip', { hasText: '--brand-accent' }),
    ).toBeVisible();
  });

  test('analyzes a dropped SVG file and creates a visual preview shortcut', async ({ page }) => {
    const svgFile = {
      name: 'logo-badge.svg',
      type: 'image/svg+xml',
      content: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="120" height="80">
          <rect width="60" height="80" fill="#e11d48" />
          <rect x="60" width="60" height="80" fill="#0284c7" />
        </svg>
      `,
    };

    await dispatchDragEvent(page, 'dragenter', { files: [svgFile] });
    await dispatchDragEvent(page, 'drop', { files: [svgFile] });

    await expect(page.locator('.source-title')).toHaveText('logo-badge.svg');
    await expect(page.locator('.meta-tag')).toHaveText('SVG');
    await expect(page.locator('.color-card .meta-hex', { hasText: '#e11d48' })).toBeVisible();
    await expect(page.locator('.color-card .meta-hex', { hasText: '#0284c7' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Open visual preview in Image Studio' }),
    ).toBeVisible();
  });

  test('shows URL overlay and analyzes a website URL dropped via text/uri-list', async ({
    page,
  }) => {
    await page.route('https://demo-brand.example/**', async (route) => {
      const url = route.request().url();
      if (url.endsWith('/theme.css')) {
        await route.fulfill({
          status: 200,
          contentType: 'text/css',
          headers: { 'access-control-allow-origin': '*' },
          body: ':root { --demo-hero: #0ea5e9; } .banner { color: var(--demo-hero); }',
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'access-control-allow-origin': '*' },
        body: `
          <!doctype html>
          <html>
            <head>
              <title>Demo Brand</title>
              <meta name="theme-color" content="#7c3aed" />
              <link rel="stylesheet" href="/theme.css" />
            </head>
            <body style="background: #f59e0b; color: #111827;">Hello</body>
          </html>
        `,
      });
    });

    const urlData = {
      'text/uri-list': '# Demo Brand\r\nhttps://demo-brand.example/',
      'text/plain': 'https://demo-brand.example/',
    };

    await dispatchDragEvent(page, 'dragenter', { data: urlData });
    await expect(page.locator('.drop-card strong')).toHaveText('Drop URL to Analyze Website');

    await dispatchDragEvent(page, 'drop', { data: urlData });
    await expect(page.locator('.drop-overlay')).toBeHidden();
    await expect(page.locator('#cc-url-input')).toHaveValue('https://demo-brand.example/');
    await expect(page.locator('.source-title')).toHaveText('Demo Brand');

    const cardHexes = page.locator('.color-card .meta-hex');
    await expect(cardHexes.filter({ hasText: '#7c3aed' })).toHaveCount(1);
    await expect(cardHexes.filter({ hasText: '#0ea5e9' })).toHaveCount(1);
    await expect(cardHexes.filter({ hasText: '#f59e0b' })).toHaveCount(1);
  });

  test('extracts and analyzes the website URL from a dropped macOS .webloc shortcut', async ({
    page,
  }) => {
    await page.route('https://shortcut-site.example/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'access-control-allow-origin': '*' },
        body: `
          <!doctype html>
          <html>
            <head><title>Shortcut Studio</title></head>
            <body style="background: #10b981; color: #6366f1;">Shortcut</body>
          </html>
        `,
      });
    });

    const weblocFile = {
      name: 'Shortcut Studio.webloc',
      type: 'application/octet-stream',
      content:
        '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>URL</key><string>https://shortcut-site.example/</string></dict></plist>',
    };

    await dispatchDragEvent(page, 'drop', { files: [weblocFile] });

    await expect(page.locator('.source-title')).toHaveText('Shortcut Studio');
    await expect(page.locator('.color-card .meta-hex', { hasText: '#10b981' })).toBeVisible();
    await expect(page.locator('.color-card .meta-hex', { hasText: '#6366f1' })).toBeVisible();
  });

  test('ignores internal window drags and shows a helpful toast for non-URL plain text', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.dispatchEvent(new Event('dragstart', { bubbles: true }));
    });
    await dispatchDragEvent(page, 'dragenter', { data: { 'text/plain': 'internal' } });
    await expect(page.locator('.drop-overlay')).toBeHidden();

    await page.evaluate(() => {
      window.dispatchEvent(new Event('dragend', { bubbles: true }));
    });

    await dispatchDragEvent(page, 'drop', {
      data: { 'text/plain': 'just plain text without a url' },
    });
    await expect(page.locator('.toast')).toContainText('Drop a website URL');
    await expect(page.locator('.source-title')).toHaveText('Sample Design System');
  });

  test('drags sample pins on the Image Studio canvas to sample colors live', async ({ page }) => {
    await page.getByRole('button', { name: 'Image', exact: true }).click();

    const stage = page.locator('.image-stage');
    const pins = page.locator('.sample-pin');
    await expect(stage).toBeVisible();
    await expect(pins).toHaveCount(5);

    const firstPin = pins.first();
    const firstStripeHex = page.locator('.img-stripe .stripe-hex').first();

    // Drag pin #1 onto the solid cream rectangle (#f4f1ea) in the built-in Bauhaus artwork
    await dragElementToStagePoint(page, firstPin, stage, 0.2, 0.25);
    await expect(firstPin).toHaveAttribute('aria-label', /#f4f1ea$/);
    await expect(firstStripeHex).toHaveText('#F4F1EA');

    // Drag pin #1 onto the solid pink rectangle (#ff98bb)
    await dragElementToStagePoint(page, firstPin, stage, 0.71, 0.7);
    await expect(firstPin).toHaveAttribute('aria-label', /#ff98bb$/);
    await expect(firstStripeHex).toHaveText('#FF98BB');
  });

  test('drags gradient stop pins on the Gradient Studio image sampler to update stops live', async ({
    page,
  }) => {
    // Visit Image Studio first to initialize the built-in Bauhaus studio image, then hand off to Gradient
    await page.getByRole('button', { name: 'Image', exact: true }).click();
    await expect(page.locator('.sample-pin')).toHaveCount(5);

    await page.getByRole('button', { name: 'Build Gradient' }).click();
    await expect(page.locator('.studio-heading')).toHaveText('Gradient Studio');

    await page.getByRole('button', { name: 'Extract from Image' }).click();
    const stage = page.locator('.sampler-stage');
    const gradPins = page.locator('.grad-pin');
    await expect(stage).toBeVisible();
    // 5 pins confirm prepareImagePixels() finished aligning pins with the 5 handoff stops
    await expect(gradPins).toHaveCount(5);

    const stop1Hex = page.getByRole('textbox', { name: 'Stop 1 hex' });
    const stop2Hex = page.getByRole('textbox', { name: 'Stop 2 hex' });

    await dragElementToStagePoint(page, gradPins.nth(0), stage, 0.2, 0.25);
    await expect(stop1Hex).toHaveValue('#f4f1ea');

    await dragElementToStagePoint(page, gradPins.nth(1), stage, 0.71, 0.7);
    await expect(stop2Hex).toHaveValue('#ff98bb');
  });

  test('drags a color handle on the Color Wheel canvas and restores it with Undo', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Color Wheel', exact: true }).click();

    const canvas = page.locator('canvas.wheel-canvas');
    await expect(canvas).toBeVisible();

    const hexInput = page.getByRole('textbox', { name: 'Active hex code' });
    const undoBtn = page.getByRole('button', { name: 'Undo' });
    const initialHex = await hexInput.inputValue();
    await expect(undoBtn).toBeDisabled();

    const box = await canvas.boundingBox();
    if (!box) throw new Error('Expected color wheel canvas bounding box');

    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const r = box.width * 0.36;

    // Drag across the color wheel from right (hue ~0°) to bottom-left (hue ~120°)
    await page.mouse.move(cx + r, cy);
    await page.mouse.down();
    await page.mouse.move(cx - r * 0.5, cy + r * 0.85, { steps: 10 });
    await page.mouse.up();

    const updatedHex = await hexInput.inputValue();
    expect(updatedHex).toMatch(/^#[0-9a-f]{6}$/);
    expect(updatedHex).not.toBe(initialHex);
    await expect(undoBtn).toBeEnabled();

    await undoBtn.click();
    await expect(hexInput).toHaveValue(initialHex);
  });
});
