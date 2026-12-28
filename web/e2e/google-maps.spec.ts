import { askMany, expect, newArea, newPerson, test } from './support';

/** Stands in for Google when it refuses a key: the map opens, then everything about it breaks. */
const REFUSING_GOOGLE = `
  let isRefused = false;
  const listeners = { addListener() {}, addListenerOnce() {}, clearInstanceListeners() {} };
  class FakeMap { addListener() {} setOptions() {} fitBounds() {} setZoom() {} getZoom() {} getCenter() {}
    constructor(element) { element.style.position = 'relative'; element.append('Oops!'); } }
  class AdvancedMarkerElement extends HTMLElement {
    constructor({ content }) { super(); this.append(content); }
    set map(_) { if (isRefused) throw new TypeError('getRootNode'); }
  }
  customElements.define('fake-marker', AdvancedMarkerElement);
  class Nothing { extend() {} setMap() {} }
  google.maps.event = listeners;
  google.maps.ColorScheme = {};
  google.maps.importLibrary = async () => ({
    Map: FakeMap, AdvancedMarkerElement, Circle: Nothing, LatLngBounds: Nothing, Point: Nothing,
  });
  google.maps.__ib__();
  setTimeout(() => { isRefused = true; window.gm_authFailure(); }, 1500);
`;

test('a key that Google refuses does not leave people without a map', async ({ browser }) => {
  const area = newArea();
  const page = await newPerson(browser, 'Amine', area.kmNorth(0));
  await askMany(page, 2, (index) => area.kmNorth(index));
  await page.route('**/api/v1/settings', (route) =>
    route.fulfill({
      json: { settings: { answer_radius_km: 10, google_maps_api_key: 'refused' } },
    }),
  );
  await page.route('https://maps.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: REFUSING_GOOGLE }),
  );
  await page.reload();
  await expect(page.getByText('Oops!')).toBeVisible();

  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.getByText('Oops!')).toBeHidden();
  await expect(page.locator('app-map-bubble')).toHaveCount(3);
});
