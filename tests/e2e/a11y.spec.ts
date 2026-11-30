import { expect, test } from '@playwright/test';
import { createMatchup, expectNoAxeViolations } from './helpers';

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe (${scheme})`, () => {
    test.use({ colorScheme: scheme });

    test(`home, create and 404 have no WCAG 2.2 AA violations @mobile`, async ({ page }) => {
      await page.goto('/');
      await expectNoAxeViolations(page);
      await page.goto('/new');
      await expectNoAxeViolations(page);
      await page.getByRole('button', { name: 'Create matchup' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expectNoAxeViolations(page);
      await page.goto('/m/999999');
      await expectNoAxeViolations(page);
    });

    test(`matchup before and after voting has no violations @mobile`, async ({ page }, info) => {
      const pairs = {
        'light-desktop': ['Express.js', 'MongoDB'],
        'dark-desktop': ['Express.js', 'MySQL'],
        'light-mobile': ['Handlebars.js', 'React'],
        'dark-mobile': ['Handlebars.js', 'Vue'],
      } as const;
      const [a, b] = pairs[`${scheme}-${info.project.name}` as keyof typeof pairs];
      await createMatchup(page, a, b);
      await expectNoAxeViolations(page);
      await page.getByRole('button', { name: `Vote ${a}` }).click();
      await expect(page.getByText('Your pick')).toBeVisible();
      await page.waitForTimeout(800); // let the bar transition settle
      await expectNoAxeViolations(page);
    });
  });
}

test('keyboard: skip link, then vote with Enter', async ({ page }) => {
  const id = await createMatchup(page, 'Angular', 'Svelte');
  await page.goto(`/m/${id}`);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  const vote = page.getByRole('button', { name: 'Vote Svelte' });
  for (let i = 0; i < 10 && !(await vote.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(vote).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Your pick')).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Vote counted for Svelte' }),
  ).toBeAttached();
});
