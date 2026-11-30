import { expect, test } from '@playwright/test';
import { createMatchup, expectNoHorizontalScroll } from './helpers';

for (const width of [320, 375, 768, 1280]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expectNoHorizontalScroll(page);
    await page.goto('/new');
    await expectNoHorizontalScroll(page);
    await page.goto('/m/1');
    await expectNoHorizontalScroll(page);
    await page.getByRole('button', { name: 'Just show me the results' }).click();
    await expectNoHorizontalScroll(page);
    await page.goto('/m/999999');
    await expectNoHorizontalScroll(page);
  });
}

test('320px: long names wrap and touch targets are at least 24px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await createMatchup(page, 'Handlebars.js', 'React Router');
  await expectNoHorizontalScroll(page);
  const sizes = await page
    .locator('main a, main button, main select, header a, header label')
    .evaluateAll((els) =>
      els
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height, text: el.textContent?.trim() ?? '' };
        }),
    );
  for (const s of sizes) {
    expect(s.h, s.text).toBeGreaterThanOrEqual(24);
    expect(s.w, s.text).toBeGreaterThanOrEqual(24);
  }
});
