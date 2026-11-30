import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Create a matchup through the UI and land on its page. */
export async function createMatchup(page: Page, a: string, b: string) {
  await page.goto('/new');
  await page.getByLabel('Contender A').selectOption({ label: a });
  await page.getByLabel('Contender B').selectOption({ label: b });
  await page.getByRole('button', { name: 'Create matchup' }).click();
  await expect(page).toHaveURL(/\/m\/\d+\?(created|existing)=1$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${a} vs ${b}`);
  return Number(new URL(page.url()).pathname.split('/').pop());
}

export async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
