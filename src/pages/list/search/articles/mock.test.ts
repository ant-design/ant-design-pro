import fakeListHandlers from '@root/mock/fakeList';
import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';

type FakeListResponse = {
  data: { list: Array<{ id: string }> };
};

const firstPage = [
  'fake-list-0',
  'fake-list-1',
  'fake-list-2',
  'fake-list-3',
  'fake-list-4',
];

function loadPage(query: Record<string, string>) {
  let payload: FakeListResponse | undefined;
  const req = { query } as unknown as Request;
  const res = {
    json: (value: FakeListResponse) => {
      payload = value;
      return res;
    },
  } as unknown as Response;
  fakeListHandlers['GET /api/fake_list'](req, res);
  if (!payload) {
    throw new Error('mock did not respond');
  }
  return payload.data.list;
}

describe('local /api/fake_list mock', () => {
  it('loads two pages without repeating rows', () => {
    const first = loadPage({ count: '5', start: '0' }).map((row) => row.id);
    const second = loadPage({ count: '5', start: '5' }).map((row) => row.id);
    expect(first).toEqual(firstPage);
    expect(second).toEqual([
      'fake-list-5',
      'fake-list-6',
      'fake-list-7',
      'fake-list-8',
      'fake-list-9',
    ]);
  });

  it('treats a missing or invalid start as the first page', () => {
    expect(loadPage({ count: '5' }).map((row) => row.id)).toEqual(firstPage);
    expect(loadPage({ count: '5', start: '-5' }).map((row) => row.id)).toEqual(
      firstPage,
    );
  });

  it('stops paging past the maximum offset', () => {
    expect(
      loadPage({ count: '5', start: '10000' }).map((row) => row.id),
    ).toEqual([
      'fake-list-10000',
      'fake-list-10001',
      'fake-list-10002',
      'fake-list-10003',
      'fake-list-10004',
    ]);
    expect(loadPage({ count: '5', start: '10001' })).toEqual([]);
  });
});
