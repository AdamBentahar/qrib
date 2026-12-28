import { ask, expect, expectAccessible, goHome, newArea, newPerson, test } from './support';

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

  // The other tests can be seen from here too.
  const title = `Where is post office ${crypto.randomUUID()}?`;
  await ask(page, title);
  await page.getByRole('button', { name: 'Like' }).click();
  await expectAccessible(page);
  await goHome(page);

  await page.getByRole('link', { name: 'Favorites' }).click();
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await page.getByRole('button', { name: 'Post question' }).click();
  await expectAccessible(page);

  await goHome(page);
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Change location' }).click();
  await expectAccessible(page);
});
