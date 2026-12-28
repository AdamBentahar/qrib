import type { Locator } from '@playwright/test';
import { emailOf, expect, newArea, newPerson, signOut, test } from './support';

test('a user signs out, then in again, and lands where they were going', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  const email = await emailOf(page);
  await signOut(page);

  await page.goto('/favorites');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('wrong horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();

  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Favorites', level: 1 })).toBeVisible();
});

test('an email that is already taken is reported next to the field', async ({ browser, page }) => {
  const existing = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  const email = await emailOf(existing);

  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByText('Email has already been taken')).toBeVisible();
});

test('a location can be chosen without sharing the position of the device', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));

  await page.getByRole('link', { name: 'Change location' }).click();
  await page.getByRole('button', { name: 'Rabat' }).click();

  await expect(page.getByRole('heading', { name: 'Near Rabat' })).toBeVisible();
});

test('signing out leaves no location behind for the next person', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));

  await signOut(page);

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

test('people choose their portrait, and others see it', async ({ page }) => {
  await page.goto('/sign-up');
  await expect(page.getByRole('radio', { name: 'Portrait' }).first()).toBeChecked();
  await page.getByRole('button', { name: 'Show others' }).click();
  const choice = page.getByRole('radio', { name: 'Portrait' }).nth(3);
  await choice.check({ force: true });
  await expect(choice).toBeChecked();
  const picture = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundImage);
  const chosen = await picture(page.locator('label:has(:checked) app-avatar'));

  await page.getByLabel('Email').fill(`${crypto.randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('correct horse');
  await page.getByRole('button', { name: 'Create account' }).click();

  const mine = page.getByRole('button', { name: 'Your account' }).locator('app-avatar');
  await expect(mine).toBeVisible();
  expect(await picture(mine)).toBe(chosen);
});

test('the whole form can be reached on a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto('/sign-up');

  const title = page.getByRole('heading', { name: 'Create your account' });
  await expect(title).toBeInViewport();
  await page.getByRole('button', { name: 'Create account' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Create account' })).toBeInViewport();
});
