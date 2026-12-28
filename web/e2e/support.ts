import { AxeBuilder } from '@axe-core/playwright';
import { Browser, Page, expect, test as base } from '@playwright/test';

/** Closes everyone's browser after each test. Their maps would add up until the machine stalls. */
const test = base.extend<{ closeAll: void }>({
  closeAll: [
    async ({ browser }, use) => {
      await use();
      await Promise.all(browser.contexts().map((context) => context.close()));
    },
    { auto: true },
  ],
});

interface Point {
  latitude: number;
  longitude: number;
}

/**
 * Every test gets an area of its own, so that tests running at the same time do not see each
 * other's questions.
 */
export function newArea() {
  const center = { latitude: Math.random() * 100 - 50, longitude: Math.random() * 300 - 150 };

  return {
    /** A point this many kilometres north of the centre. */
    kmNorth: (km: number): Point => ({ ...center, latitude: center.latitude + km / 111.32 }),
  };
}

/**
 * Opens a browser of their own for someone who has just signed up at the given place. Their device
 * may share its position, so the app finds them without asking.
 */
export async function newPerson(browser: Browser, name: string, at: Point): Promise<Page> {
  const context = await browser.newContext({ geolocation: at, permissions: ['geolocation'] });
  // The tests are about our bubbles, not about the tiles of a public server.
  await context.route('https://tiles.openfreemap.org/**', (route) => route.abort());
  const page = await context.newPage();

  await page.goto('/sign-up');
  await page.getByLabel('Email').fill(`${name}-${crypto.randomUUID()}@example.com`.toLowerCase());
  await page.getByLabel('Password').fill('correct horse');
  await page.getByLabel('First name').fill(name);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Near you' })).toBeVisible();
  return page;
}

export async function ask(page: Page, title: string): Promise<void> {
  await goHome(page);
  await page.getByRole('link', { name: 'Ask', exact: true }).click();
  await page.getByLabel('Your question').fill(title);
  await page.getByLabel('Details').fill('Any help is welcome.');
  await page.getByLabel('Name of the place').fill('Main square');
  await page.getByRole('button', { name: 'Post question' }).click();
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
}

/** Posts many questions at once, without going through the form. */
export async function askMany(
  page: Page,
  count: number,
  at: (index: number) => Point,
): Promise<string[]> {
  const ids: string[] = [];
  for (let index = 1; index <= count; index++) {
    const question = { title: `Question ${index}`, content: 'Any idea?', location: at(index) };
    const response = await page.request.post('/api/v1/questions', { data: { question } });
    ids.push(((await response.json()) as { question: { id: string } }).question.id);
  }
  return ids;
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Your account' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
}

/** The email that `newPerson` signed up with. */
export async function emailOf(page: Page): Promise<string> {
  return (await page.locator('.email').textContent()) ?? '';
}

/** Back to the list, the way everyone gets there: from the logo. */
export async function goHome(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Qrib, home' }).click();
}

export async function expectAccessible(page: Page): Promise<void> {
  // Colours are only right once things have finished appearing.
  await page.waitForTimeout(1_000);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join('\n')}`),
  ).toEqual([]);
}

export { expect, test };

/** Moves a real finger, unlike `mouse.wheel`, which also scrolls what a finger cannot. */
export async function swipeUp(page: Page, x: number, y: number, distance: number): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at === undefined ? [] : [{ x, y: at }],
    });
  await send('touchStart', y);
  for (let step = 1; step <= 10; step++) {
    await send('touchMove', y - (distance * step) / 10);
  }
  await send('touchEnd');
}
