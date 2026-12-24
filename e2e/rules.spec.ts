import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('paginates sorted matches and reports their total', async ({
  request,
}) => {
  const response = await request.get('/api/rule', {
    headers: { Accept: 'application/json' },
    params: {
      name: 'TradeCode 4',
      sorter: JSON.stringify({ key: 'ascend' }),
      current: 2,
      pageSize: 10,
    },
  });
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    data: [{ name: 'TradeCode 49' }],
    total: 11,
  });
});

test('creates a rule with the submitted name and description', async ({
  page,
  request,
}) => {
  const name = `Rule ${randomUUID()}`;
  const desc = 'Created from the rule form';
  await page.route('**/api/currentUser', (route) =>
    route.fulfill({ json: { data: { name: 'Admin', access: 'admin' } } }),
  );
  await page.goto('/list/table-list');
  await page.getByRole('button', { name: /\bNew$/ }).click();

  const dialog = page.getByRole('dialog', { name: 'New Rule' });
  await dialog.locator('#name').fill(name);
  await dialog.locator('#desc').fill(desc);
  const created = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/rule' &&
      response.request().method() === 'POST',
  );
  await dialog.getByRole('button', { name: 'OK', exact: true }).click();

  const { key } = await (await created).json();
  try {
    const row = page.getByRole('row').filter({ hasText: name });
    await expect(row).toContainText(desc);
    const response = await request.get('/api/rule', {
      headers: { Accept: 'application/json' },
      params: { name },
    });
    expect(await response.json()).toMatchObject({
      data: [{ key, name, desc }],
    });
  } finally {
    await request.post('/api/rule', { data: { method: 'delete', key: [key] } });
  }
});
