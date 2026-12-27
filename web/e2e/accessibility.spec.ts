import { ask, expect, expectAccessible, newArea, newPerson, test } from './support';

test('every page passes the WCAG 2.1 AA checks of axe', async ({ browser, page }) => {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expectAccessible(page);

  const amine = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  await expectAccessible(amine);

  await ask(amine, 'Where is the post office?');
  await expectAccessible(amine);

  await amine.getByRole('link', { name: 'Ask', exact: true }).click();
  await amine.getByRole('button', { name: 'Post question' }).click();
  await expectAccessible(amine);

  await amine.getByRole('link', { name: 'Nearby', exact: true }).click();
  await expect(amine.locator('app-question-list h2')).toHaveText('Where is the post office?');
  await expectAccessible(amine);

  await amine.getByRole('button', { name: 'Change location' }).click();
  await expectAccessible(amine);
});
