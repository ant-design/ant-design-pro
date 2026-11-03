import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import * as service from './service';

vi.mock('@/components', () => {
  const Row = ({ children }: any) => <div>{children}</div>;
  const TagSelect = Object.assign(Row, {
    Option: ({ children }: any) => <div>{children}</div>,
  });
  return {
    ArticleListContent: () => null,
    StandardFormRow: Row,
    TagSelect,
  };
});

vi.mock('./style.style', () => ({
  default: () => ({
    styles: {
      listItemExtra: 'list-item-extra',
      listItemMetaTitle: 'list-item-meta-title',
      selfTrigger: 'self-trigger',
    },
  }),
}));

vi.mock('./service', () => ({
  queryFakeList: vi.fn(),
}));

import Articles from './index';

const mockQueryFakeList = vi.mocked(service.queryFakeList);

function responseFor(start: number) {
  return {
    data: {
      list: Array.from({ length: 5 }, (_, i) => ({
        id: `fake-list-${start + i}`,
        title: `title-${start + i}`,
        href: '#',
        star: 0,
        like: 0,
        message: 0,
        updatedAt: 0,
        members: [],
      })) as any,
    },
  };
}

describe('Articles list pagination', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    mockQueryFakeList.mockImplementation(async (params) =>
      responseFor(params.start ?? 0),
    );
  });

  it('restarts at offset 0 and caches under the new filter key', async () => {
    const screen = await render(
      <QueryClientProvider client={queryClient}>
        <Articles />
      </QueryClientProvider>,
    );

    await vi.waitFor(() => {
      expect(mockQueryFakeList).toHaveBeenCalledWith({
        count: 5,
        start: 0,
      });
    });

    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain('title-4');
    });
    for (let i = 0; i < 5; i += 1) {
      expect(screen.container.textContent).toContain(`title-${i}`);
    }
    expect(screen.container.textContent).not.toContain('title-5');

    await screen.getByRole('button', { name: /加载更多/ }).click();
    await vi.waitFor(() => {
      expect(mockQueryFakeList).toHaveBeenCalledWith({
        count: 5,
        start: 5,
      });
    });
    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain('title-9');
    });
    for (let i = 0; i < 10; i += 1) {
      expect(screen.container.textContent).toContain(`title-${i}`);
    }

    await screen.getByRole('button', { name: '只看自己的' }).click();
    await vi.waitFor(() => {
      expect(mockQueryFakeList).toHaveBeenCalledWith({
        count: 5,
        start: 0,
        owner: ['wzj'],
      });
    });

    const oldKey = queryClient.getQueryData(['search-articles', 5, {}]) as {
      pages: unknown[];
    };
    expect(oldKey.pages).toHaveLength(2);

    const filteredKey = queryClient.getQueryData([
      'search-articles',
      5,
      { owner: ['wzj'] },
    ]) as { pages: unknown[] };
    expect(filteredKey.pages).toHaveLength(1);
  });
});
