import { ask, expect, expectAccessible, newArea, newPerson, test } from './support';

test('the pages for visitors pass the WCAG 2.1 AA checks of axe', async ({ page }) => {
  for (const [path, button] of [
    ['/sign-in', 'Sign in'],
    ['/sign-up', 'Create account'],
  ]) {
    await page.goto(path);
    await expectAccessible(page);

    await page.getByRole('button', { name: button }).click();
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
    await expectAccessible(page);
  }
});

test('the pages for users pass the WCAG 2.1 AA checks of axe', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  await expectAccessible(page);

  await ask(page, 'Where is the post office?');
  await page.getByRole('button', { name: 'Like' }).click();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Favorites' }).click();
  await expect(page.getByRole('link', { name: 'Where is the post office?' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await page.getByRole('button', { name: 'Post question' }).click();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Nearby', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Where is the post office?' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Change location' }).click();
  await expectAccessible(page);

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Where are you right now?' })).toBeVisible();
  await expectAccessible(page);
});
