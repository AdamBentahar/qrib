import { expect, newArea, newPerson, test } from './support';

test('a user signs out, then in again, and lands where they were going', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  const email = await page.locator('.name').getAttribute('title');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  await page.goto('/favorites');
  await page.getByLabel('Email').fill(email ?? '');
  await page.getByLabel('Password').fill('wrong horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();

  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Favorites', level: 1 })).toBeVisible();
});

test('an email that is already taken is reported next to the field', async ({ browser, page }) => {
  const existing = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  const email = await existing.locator('.name').getAttribute('title');

  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(email ?? '');
  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByText('Email has already been taken')).toBeVisible();
});

test('a location can be chosen without sharing the position of the device', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));

  await page.getByRole('button', { name: 'Change location' }).click();
  await page.getByRole('button', { name: 'Rabat' }).click();

  await expect(page.getByRole('heading', { name: 'Near Rabat' })).toBeVisible();
});

test('signing out leaves no location behind for the next person', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('latitude');
});

test('a new user reaches the questions of a city in one step', async ({ page }) => {
  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Create account' }).click();

  await page.getByRole('button', { name: 'Tangier' }).click();

  await expect(page.getByRole('heading', { name: 'Near Tangier' })).toBeVisible();
});
