import { ask, askMany, expect, goHome, newArea, newPerson, swipeUp, test } from './support';

test('someone new in town asks a question and a neighbour answers it', async ({ browser }) => {
  const area = newArea();
  const amine = await newPerson(browser, 'Amine', area.kmNorth(0));
  const sara = await newPerson(browser, 'Sara', area.kmNorth(1.05));

  await ask(amine, 'Where can I print two pages?');
  await expect(amine.getByText('This is your question.')).toBeVisible();

  await sara.reload();
  await sara.getByRole('link', { name: 'Where can I print two pages?' }).click();
  await sara.getByLabel('Your answer').fill('Behind the station.\nOpen until 8 pm.');
  await sara.getByRole('button', { name: 'Post answer' }).click();
  await expect(sara.getByRole('heading', { name: '1 answer' })).toBeVisible();
  await expect(sara.getByLabel('Your answer')).toHaveValue('');

  // Amine does not have to do anything.
  await expect(amine.getByText('Behind the station.')).toBeVisible({ timeout: 20_000 });
  await expect(amine.locator('.answer')).toContainText('Sara within 1.5 km');
});

test('the list shows what the last neighbour said', async ({ browser }) => {
  const area = newArea();
  const amine = await newPerson(browser, 'Amine', area.kmNorth(0));
  const [id] = await askMany(amine, 1, () => area.kmNorth(0));
  for (const [name, content] of [
    ['Sara', 'Try the market.'],
    ['Mehdi', 'Closed on Mondays.'],
  ]) {
    const neighbour = await newPerson(browser, name, area.kmNorth(0));
    const answer = { content, location: area.kmNorth(0.2) };
    await neighbour.request.post(`/api/v1/questions/${id}/answers`, { data: { answer } });
  }

  await amine.reload();

  const row = amine.locator('app-question-row', { hasText: 'Question 1' });
  await expect(row).toContainText('Closed on Mondays.');
  await expect(row).toContainText('2 answers');
  await expect(row.locator('.faces app-avatar')).not.toHaveCount(0);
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
  await expect(reader.locator('.limit')).toContainText('Further than 10 km');
  await expect(reader.locator('.limit + app-question-row')).toContainText('Fifteen kilometres');
  await expect(reader.locator('app-question-row app-distance-chip').first()).toContainText(
    '300 m to the north',
  );

  await reader.getByLabel('How far to look').selectOption('Within 5 km');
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

test('questions can be opened from the map', async ({ browser, isMobile }) => {
  const area = newArea();
  await ask(await newPerson(browser, 'Amine', area.kmNorth(0.4)), 'Where is the bakery?');
  const reader = await newPerson(browser, 'Reader', area.kmNorth(0));

  if (isMobile) {
    await reader.getByRole('button', { name: 'Show map' }).click();
    await expect(reader.getByRole('button', { name: 'Show list' })).toBeVisible();
  }
  await reader.locator('app-map').getByRole('button', { name: 'Where is the bakery?' }).click();

  await expect(
    reader.getByRole('heading', { name: 'Where is the bakery?', level: 1 }),
  ).toBeVisible();
});

test('a question is posted where the map was moved to', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await expect(page.locator('app-map .pick')).toContainText('Here?');
  await page.getByLabel('Your question').fill('Is the bridge open?');
  await page.getByLabel('Details').fill('Any help is welcome.');
  await expect(page.locator('app-map .pick')).toContainText('Is the bridge open?');

  // The map has to come to rest at the start before it can be moved.
  await page.waitForTimeout(3_000);
  await page.locator('app-map canvas').focus();
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: 'Post question' }).click();
  await expect(page.getByRole('heading', { name: 'Is the bridge open?', level: 1 })).toBeVisible();

  await expect(page.locator('app-distance-chip')).toContainText(/\d+ m to the north/);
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
  await page.getByLabel('How far to look').selectOption('Within 5 km');
  await page.getByRole('button', { name: 'Show more questions' }).click();
  const question = page.getByRole('link', { name: 'Question 24' });

  await question.click();
  await expect(page.getByRole('heading', { name: 'Question 24', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Like' }).click();
  await expect(page.getByRole('button', { name: 'Like 1 so far' })).toBeVisible();
  await page.goBack();

  await expect(question).toBeInViewport();
  await expect(page.getByLabel('How far to look')).toHaveValue('Within 5 km');
  await expect(page.locator('app-question-row', { has: question })).toContainText('Like 1');
});

test('no page scrolls sideways', async ({ browser }) => {
  const area = newArea();
  // The other tests can be seen from here too.
  const word = crypto.randomUUID().replaceAll('-', '').padEnd(120, 'W');
  await ask(await newPerson(browser, 'Amine', area.kmNorth(100)), word);
  const page = await newPerson(browser, 'Visitor', area.kmNorth(0));
  const overflow = () =>
    page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth);

  await page.getByLabel('How far to look').selectOption('Everywhere');
  await expect(page.getByRole('link', { name: word })).toBeVisible();
  expect(await overflow()).toBe(0);

  await page.getByRole('link', { name: word }).click();
  await expect(page.getByRole('heading', { name: 'You are 100 km away' })).toBeVisible();
  expect(await overflow()).toBe(0);
  await goHome(page);

  for (const [link, heading] of [
    ['Ask', 'What do you need to know?'],
    ['Favorites', 'Favorites'],
  ]) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    expect(await overflow()).toBe(0);
    await goHome(page);
  }
});

test('the list looks further by itself when nothing is near', async ({ browser }) => {
  const area = newArea();
  // The other tests can be seen from here too.
  const title = `Is lake ${crypto.randomUUID()} open?`;
  await ask(await newPerson(browser, 'Amine', area.kmNorth(60)), title);
  const page = await newPerson(browser, 'Reader', area.kmNorth(0));

  await expect(page.getByLabel('How far to look')).toHaveValue('Everywhere');
  await expect(page.getByRole('link', { name: title })).toBeVisible();

  // Somewhere else, it starts near again.
  await ask(await newPerson(browser, 'Sara', { latitude: 34.0209, longitude: -6.8416 }), 'Open?');
  await page.getByRole('link', { name: 'Change location' }).click();
  await page.getByRole('button', { name: 'Rabat' }).click();
  await expect(page.getByRole('heading', { name: 'Near Rabat' })).toBeVisible();
  await expect(page.getByLabel('How far to look')).toHaveValue('Within 25 km');
});

test('a question that was left half written is still there', async ({ browser }) => {
  const page = await newPerson(browser, 'Amine', newArea().kmNorth(0));
  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await page.getByLabel('Your question').fill('Where is the');
  await goHome(page);

  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await expect(page.getByLabel('Your question')).toHaveValue('Where is the');
});

test('on a slow connection, what is already known is there at once', async ({ browser }) => {
  const area = newArea();
  const asker = await newPerson(browser, 'Amine', area.kmNorth(0));
  const [id] = await askMany(asker, 1, () => area.kmNorth(0));
  const reader = await newPerson(browser, 'Sara', area.kmNorth(0));
  const answer = { content: 'Behind the station.', location: area.kmNorth(0) };
  await reader.request.post(`/api/v1/questions/${id}/answers`, { data: { answer } });
  await reader.reload();
  const link = reader.getByRole('link', { name: 'Question 1' });
  await expect(link).toBeVisible();

  await reader.route(`**/api/v1/questions/${id}**`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 5_000));
    await route.continue().catch(() => undefined);
  });
  await link.click();

  const soon = { timeout: 2_500 };
  await expect(reader.getByRole('heading', { name: 'Question 1' })).toBeVisible(soon);
  await expect(reader.getByText('Behind the station.')).toBeVisible(soon);
});

test('the way back leads to where they were in the list they came from', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  const [liked] = await askMany(page, 15, (index) => area.kmNorth(index));
  await page.request.put(`/api/v1/questions/${liked}/like`);
  await page.reload();
  // The panel scrolls on a computer, and the page itself on a phone.
  const scrolled = () =>
    page.evaluate(() => Math.max(scrollY, document.querySelector('main.sheet')!.scrollTop));

  const far = page.getByRole('link', { name: 'Question 12' });
  await far.scrollIntoViewIfNeeded();
  await far.click();
  await expect(page.getByRole('heading', { name: 'Question 12' })).toBeVisible();
  await page.getByRole('link', { name: 'Nearby' }).first().click();
  await expect(far).toBeInViewport();
  expect(await scrolled()).toBeGreaterThan(100);

  await page.goto('/favorites');
  await page.getByRole('link', { name: 'Question 1' }).click();
  await page.locator('.back', { hasText: 'Favorites' }).click();
  await expect(page.getByRole('heading', { name: 'Favorites' })).toBeVisible();
});

test('a finger scrolls the page from wherever it is on a phone', async ({ browser, isMobile }) => {
  test.skip(!isMobile);
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await askMany(page, 12, (index) => area.kmNorth(index));
  await page.reload();
  await expect(page.getByRole('link', { name: 'Question 1', exact: true })).toBeVisible();
  const { width, height } = page.viewportSize()!;

  const places = { map: 0.25, list: 0.6, tabs: 0.93 };
  for (const [place, share] of Object.entries(places)) {
    await page.evaluate(() => scrollTo(0, 0));
    await swipeUp(page, width / 2, height * share, 150);
    await expect.poll(() => page.evaluate(() => scrollY), place).toBeGreaterThan(80);
  }
});

test('a tap opens the map of a phone, and a swipe brings the list back', async ({
  browser,
  isMobile,
}) => {
  test.skip(!isMobile);
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await askMany(page, 8, (index) => area.kmNorth(index));
  await page.reload();
  await expect(page.locator('app-question-row')).toHaveCount(8);
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  const { width, height } = page.viewportSize()!;

  await page.touchscreen.tap(30, 130);
  await expect(page.getByRole('button', { name: 'Show list' })).toBeVisible();

  await page.waitForTimeout(600);
  await swipeUp(page, width / 2, height - 30, 150);
  await expect(page.getByRole('button', { name: 'Show map' })).toBeAttached();
});

test('a place that was chosen stays chosen when the window changes', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  const { width, height } = page.viewportSize()!;
  await page.waitForTimeout(1_200);

  const [x, y] = [width * 0.75, height * 0.25];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y, { steps: 10 });
  await page.mouse.up();
  // Moving the map is not leaving the field: nothing is missing yet.
  await expect(page.getByText('Write your question in a few words.')).toBeHidden();

  await page.setViewportSize({ width: width - 40, height });
  await page.waitForTimeout(1_200);
  await page.getByLabel('Your question').fill('Is this the spot?');
  await page.getByLabel('Details').fill('It should be.');
  const request = page.waitForRequest(
    (sent) => sent.method() === 'POST' && sent.url().endsWith('/questions'),
  );
  await page.getByRole('button', { name: 'Post question' }).click();
  const { question } = (await request).postDataJSON() as {
    question: { location: { longitude: number } };
  };
  expect(question.location.longitude).toBeGreaterThan(area.kmNorth(0).longitude + 0.0005);
});

test('the focus follows people who use a keyboard to the page they open', async ({
  browser,
  isMobile,
}) => {
  test.skip(isMobile);
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await askMany(page, 1, () => area.kmNorth(0));
  await page.reload();

  await page.getByRole('link', { name: 'Question 1' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Question 1' })).toBeVisible();
  await page.keyboard.press('Tab');

  await expect(page.getByRole('link', { name: 'Nearby' }).last()).toBeFocused();
});
