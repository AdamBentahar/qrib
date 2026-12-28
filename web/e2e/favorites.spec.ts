import { ask, askMany, expect, goHome, newArea, newPerson, test } from './support';

test('liked questions are kept in favorites until they are removed', async ({ browser }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0)), 'Who plays chess here?');
  const sara = await newPerson(browser, 'Sara', area.kmNorth(1));

  await sara.getByRole('button', { name: 'Like' }).click();
  const liked = sara.getByRole('button', { name: 'Like 1 so far' });
  await expect(liked).toHaveAttribute('aria-pressed', 'true');

  await sara.getByRole('link', { name: 'Favorites' }).click();
  const favorite = sara.getByRole('link', { name: 'Who plays chess here?' });
  await expect(favorite).toBeVisible();

  await liked.click();
  await expect(sara.getByRole('heading', { name: 'No favorites yet' })).toBeVisible();
  await expect(sara.getByRole('heading', { name: 'Favorites', exact: true })).toBeFocused();

  await sara.getByRole('button', { name: 'Undo' }).click();
  await expect(favorite).toBeVisible();
  await sara.reload();
  await expect(favorite).toBeVisible();
});

test('removing a favorite does not make the next page skip one', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  for (const id of await askMany(page, 22, () => area.kmNorth(1))) {
    await page.request.put(`/api/v1/questions/${id}/like`);
  }
  await page.getByRole('link', { name: 'Favorites' }).click();
  const titles = page.locator('app-question-list h2');
  await expect(titles).toHaveCount(20);

  await page.getByRole('button', { name: 'Like 1 so far' }).first().click();
  await expect(titles).toHaveCount(19);
  await page.getByRole('button', { name: 'Show more questions' }).click();

  await expect(titles).toHaveText(
    Array.from({ length: 21 }, (_, index) => `Question ${21 - index}`),
  );
});

test('an undo that fails says so', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await ask(page, 'Where is the library?');
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like 1 so far' })).toBeVisible();
  await goHome(page);
  await page.getByRole('link', { name: 'Favorites' }).click();
  await expect(page.getByRole('heading', { name: 'Favorites', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Like 1 so far' }).click();

  await page.route('**/like', (route) => route.abort());
  await page.getByRole('button', { name: 'Undo' }).click();

  await expect(page.getByText('This question was not put back.')).toBeVisible();
});
