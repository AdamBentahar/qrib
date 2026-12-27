import { ask, askMany, expect, newArea, newPerson, test } from './support';

test('someone new in town asks a question and a neighbour answers it', async ({ browser }) => {
  const area = newArea();
  const amine = await newPerson(browser, 'Amine', area.kmNorth(0));
  const sara = await newPerson(browser, 'Sara', area.kmNorth(1.05));

  await ask(amine, 'Where can I print two pages?');
  await expect(amine.getByText('This is your question.')).toBeVisible();

  await sara.reload();
  await sara.getByRole('link', { name: 'Where can I print two pages?' }).click();
  await sara.getByRole('button', { name: 'Write an answer' }).click();
  await expect(sara.getByLabel('Your answer')).toBeFocused();
  await sara.getByLabel('Your answer').fill('Behind the station.\nOpen until 8 pm.');
  await sara.getByRole('button', { name: 'Post answer' }).click();
  await expect(sara.getByRole('heading', { name: '1 answer' })).toBeVisible();
  await expect(sara.getByLabel('Your answer')).toHaveValue('');

  await amine.reload();
  await expect(amine.getByText('Behind the station.')).toBeVisible();
  await expect(amine.locator('.answer')).toContainText('Sara within 1.5 km');
});

test('questions are sorted by distance, and can be limited to a radius', async ({ browser }) => {
  const area = newArea();
  for (const [title, km] of [
    ['Fifteen kilometres', 15],
    ['Next door', 0.3],
    ['Three kilometres', 3],
  ] as const) {
    await ask(await newPerson(browser, 'Asker', area.kmNorth(km)), title);
  }

  const reader = await newPerson(browser, 'Reader', area.kmNorth(0));
  const titles = reader.locator('app-question-list h2');
  await expect(titles).toHaveText(['Next door', 'Three kilometres', 'Fifteen kilometres']);
  await expect(reader.getByText('You can answer within 10 km.')).toBeVisible();
  await expect(reader.locator('.limit + app-question-item')).toContainText('Fifteen kilometres');
  await expect(reader.locator('app-question-list app-distance-plate').first()).toContainText(
    '300 m',
  );

  await reader.getByText('5 km', { exact: true }).click();
  await expect(titles).toHaveText(['Next door', 'Three kilometres']);
});

test('someone too far away can read a question but not answer it', async ({ browser }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0)), 'Is the pool open?');
  const visitor = await newPerson(browser, 'Visitor', area.kmNorth(20));

  await visitor.getByRole('link', { name: 'Is the pool open?' }).click();

  await expect(visitor.getByRole('heading', { name: 'You are 20 km away' })).toBeVisible();
  await expect(visitor.getByText('Only people close to this place can answer.')).toBeVisible();
  await expect(visitor.getByLabel('Your answer')).toBeHidden();
});

test('questions can be found on the map', async ({ browser, isMobile }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0.4)), 'Where is the bakery?');
  const reader = await newPerson(browser, 'Reader', area.kmNorth(0));

  if (isMobile) {
    await reader.getByRole('button', { name: 'Show map' }).click();
  }
  await reader.getByRole('button', { name: 'Where is the bakery?' }).click();

  const item = isMobile ? reader.locator('.map-card') : reader.locator('app-question-item.active');
  await expect(item).toContainText('Where is the bakery?');
});

test('a form says what is missing', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  await page.getByRole('link', { name: 'Ask', exact: true }).click();

  await page.getByRole('button', { name: 'Post question' }).click();

  await expect(page.getByText('Write your question in a few words.')).toBeVisible();
  await expect(page.getByLabel('Your question')).toBeFocused();
});

test('an answer posted before the others have loaded does not hide them', async ({ browser }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0)), 'Is there a bus to the beach?');
  const answer = async (name: string, content: string) => {
    const page = await newPerson(browser, name, area.kmNorth(1));
    await page.route('**/answers', async (route) => {
      if (route.request().method() === 'GET') {
        await new Promise((resolve) => setTimeout(resolve, 1_500));
      }
      await route.continue();
    });
    await page.getByRole('link', { name: 'Is there a bus to the beach?' }).click();
    await page.getByLabel('Your answer').fill(content);
    await page.getByRole('button', { name: 'Post answer' }).click();
    return page;
  };

  await expect((await answer('Sara', 'Every hour.')).getByText('Every hour.')).toBeVisible();
  const mehdi = await answer('Mehdi', 'Not on Sundays.');

  await expect(mehdi.locator('.answer')).toHaveText([/Every hour/, /Not on Sundays/]);
});

test('going back to the list finds it as it was', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await askMany(page, 25, (index) => area.kmNorth(index / 10));
  await page.reload();
  await page.getByText('5 km', { exact: true }).click();
  await page.getByRole('button', { name: 'Show more questions' }).click();
  const question = page.getByRole('link', { name: 'Question 24' });

  await question.click();
  await expect(page.getByRole('heading', { name: 'Question 24', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like 1 so far' })).toBeVisible();
  await page.goBack();

  await expect(question).toBeInViewport();
  await expect(page.getByRole('radio', { name: '5 km', exact: true })).toBeChecked();
  await expect(page.locator('app-question-item', { has: question })).toContainText('Like 1');
});

test('no page scrolls sideways', async ({ browser }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(900)), 'W'.repeat(120));
  const page = await newPerson(browser, 'Visitor', area.kmNorth(0));
  const overflow = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

  await page.getByText('Everywhere').click();
  await expect(page.getByRole('link', { name: 'WWW' })).toBeVisible();
  await expect(page.getByRole('article').filter({ hasText: 'WWW' })).toContainText(
    'Too far to answer',
  );
  expect(await overflow()).toBe(0);

  await page.getByRole('link', { name: 'WWW' }).click();
  await expect(page.getByRole('heading', { name: 'You are 900 km away' })).toBeVisible();
  expect(await overflow()).toBe(0);

  for (const [link, heading] of [
    ['Ask', 'What do you need to know?'],
    ['Favorites', 'Favorites'],
  ]) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    expect(await overflow()).toBe(0);
  }
});
