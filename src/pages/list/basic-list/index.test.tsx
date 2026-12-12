import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import type { BasicListItemDataType } from './data.d';
import * as service from './service';

vi.mock('@ant-design/pro-components', () => ({
  PageContainer: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('./service', () => ({
  queryFakeList: vi.fn(),
  addFakeList: vi.fn(),
  updateFakeList: vi.fn(),
  removeFakeList: vi.fn(),
}));

// Stand-in for the modal form: submitting adds a task, or renames the one being edited
vi.mock('./components/OperationModal', () => ({
  default: ({ open, current, onSubmit }: any) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSubmit(
            current?.id
              ? { ...current, title: 'Renamed task' }
              : { title: 'New task', owner: 'Serati Ma' },
          )
        }
      >
        submit-operation
      </button>
    ) : null,
}));

import BasicList from './index';

const makeItem = (id: string, title: string) =>
  ({
    id,
    title,
    owner: 'Serati Ma',
    href: 'https://ant.design',
    logo: '',
    subDescription: '',
    status: 'active',
    percent: 50,
    createdAt: 0,
  }) as unknown as BasicListItemDataType;

describe('BasicList', () => {
  let queryClient: QueryClient;
  const existing = makeItem('fake-list-0', 'Alipay');

  const renderList = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <BasicList />
      </QueryClientProvider>,
    );

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
    // The demo backends regenerate the list on every GET, so a refetch never
    // contains a change made by an earlier POST.
    vi.mocked(service.queryFakeList).mockResolvedValue({
      data: { list: [existing] },
    });
  });

  it('shows a task added from the modal', async () => {
    vi.mocked(service.addFakeList).mockResolvedValue({
      data: { list: [makeItem('fake-list-1', 'New task'), existing] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();

    // count lets the Worker rebuild the list at the size the page loaded
    expect(service.addFakeList).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New task', count: 50 }),
    );
    await expect.element(screen.getByText('New task')).toBeInTheDocument();
  });

  it('shows the new title of an edited task', async () => {
    vi.mocked(service.updateFakeList).mockResolvedValue({
      data: { list: [{ ...existing, title: 'Renamed task' }] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: '编辑' }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();

    expect(service.updateFakeList).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'fake-list-0', title: 'Renamed task' }),
    );
    await expect.element(screen.getByText('Renamed task')).toBeInTheDocument();
  });

  it('removes a deleted task from the list', async () => {
    vi.mocked(service.removeFakeList).mockResolvedValue({
      data: { list: [] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: /更多/ }).hover();
    await screen.getByRole('menuitem', { name: '删除' }).click();
    await screen.getByRole('button', { name: /确\s*认/ }).click();

    expect(service.removeFakeList).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'fake-list-0' }),
    );
    await expect.element(screen.getByText('Alipay')).not.toBeInTheDocument();
  });
});
