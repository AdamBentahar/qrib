import { ask, expect, newArea, newPerson, test } from './support';

test('liked questions are kept in favorites until they are removed', async ({ browser }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0)), 'Who plays chess here?');
  const sara = await newPerson(browser, 'Sara', area.kmNorth(1));

  await sara.getByRole('button', { name: 'Like, 0 so far' }).click();
  const liked = sara.getByRole('button', { name: 'Like, 1 so far' });
  await expect(liked).toHaveAttribute('aria-pressed', 'true');

  await sara.getByRole('link', { name: 'Favorites' }).click();
  const favorite = sara.getByRole('link', { name: 'Who plays chess here?' });
  await expect(favorite).toBeVisible();

  await liked.click();
  await expect(sara.getByRole('heading', { name: 'No favorites yet' })).toBeVisible();

  await sara.getByRole('button', { name: 'Undo' }).click();
  await expect(favorite).toBeVisible();
  await sara.reload();
  await expect(favorite).toBeVisible();
});
