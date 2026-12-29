import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

let nextTitle = 'New task';

// Stand-in for the modal form: submitting adds a task, or renames the one being edited.
// Like the real form, it submits only its fields, so the values carry no id.
vi.mock('./components/OperationModal', () => ({
  default: ({ open, current, onSubmit }: any) =>
    open ? (
      <button
        type="button"
        onClick={() =>
          onSubmit(
            current?.id
              ? { title: 'Renamed task', owner: current.owner }
              : { title: nextTitle, owner: 'Serati Ma' },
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
    nextTitle = 'New task';
    // The demo backends regenerate the list on every GET, so a refetch never
    // contains a change made by an earlier POST.
    vi.mocked(service.queryFakeList).mockResolvedValue({
      data: { list: [existing] },
    });
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
  });

  it('shows a task added from the modal', async () => {
    vi.mocked(service.addFakeList).mockResolvedValue({
      data: { list: [makeItem('fake-list-1', 'New task'), existing] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();

    expect(service.addFakeList).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New task' }),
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

  it('keeps every task added in a row, although the API keeps no state', async () => {
    // Like the demo APIs: each response is a fresh list plus the created item
    vi.mocked(service.addFakeList).mockImplementation(async (params: any) => ({
      data: { list: [makeItem('fake-list-1', params.title), existing] },
    }));
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    nextTitle = 'Task A';
    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('Task A')).toBeInTheDocument();

    nextTitle = 'Task B';
    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('Task B')).toBeInTheDocument();

    await expect.element(screen.getByText('Task A')).toBeInTheDocument();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();
    // Alipay plus the two added tasks
    expect(document.querySelectorAll('.ant-list-item')).toHaveLength(3);
  });

  it('grows the full 50-task list to 52 after two adds', async () => {
    // The page asks for 50 tasks, and each add answers with the new task plus a fresh 50
    const fresh = Array.from({ length: 50 }, (_, i) =>
      makeItem(`fake-list-${i}`, `Seed task ${i}`),
    );
    vi.mocked(service.queryFakeList).mockResolvedValue({
      data: { list: fresh },
    });
    let nextId = 50;
    vi.mocked(service.addFakeList).mockImplementation(async (params: any) => ({
      data: {
        list: [makeItem(`fake-list-${nextId++}`, params.title), ...fresh],
      },
    }));
    const screen = await renderList();
    await expect
      .element(screen.getByText('Seed task 0', { exact: true }))
      .toBeInTheDocument();

    nextTitle = 'Task A';
    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('Task A')).toBeInTheDocument();

    nextTitle = 'Task B';
    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('Task B')).toBeInTheDocument();
    await expect.element(screen.getByText('Task A')).toBeInTheDocument();

    const cached = queryClient.getQueryData<{ list: BasicListItemDataType[] }>([
      'basic-list',
    ]);
    expect(cached?.list).toHaveLength(52);
    // 52 tasks at five a page
    await expect
      .element(screen.getByTitle('11', { exact: true }))
      .toBeInTheDocument();
  });

  it('keeps a deleted task gone after a later add', async () => {
    const other = makeItem('fake-list-1', 'Ant Design');
    vi.mocked(service.queryFakeList).mockResolvedValue({
      data: { list: [existing, other] },
    });
    vi.mocked(service.removeFakeList).mockResolvedValue({
      data: { list: [other] },
    });
    // The stateless API brings the deleted item back in the add response
    vi.mocked(service.addFakeList).mockResolvedValue({
      data: { list: [makeItem('fake-list-2', 'New task'), existing, other] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: /更多/ }).first().hover();
    await screen.getByRole('menuitem', { name: '删除' }).click();
    await screen.getByRole('button', { name: /确\s*认/ }).click();
    await expect.element(screen.getByText('Alipay')).not.toBeInTheDocument();

    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('New task')).toBeInTheDocument();
    await expect.element(screen.getByText('Alipay')).not.toBeInTheDocument();
    await expect.element(screen.getByText('Ant Design')).toBeInTheDocument();
  });

  it('keeps an added task when the window gets focus again', async () => {
    vi.mocked(service.addFakeList).mockResolvedValue({
      data: { list: [makeItem('fake-list-1', 'New task'), existing] },
    });
    const screen = await renderList();
    await expect.element(screen.getByText('Alipay')).toBeInTheDocument();

    await screen.getByRole('button', { name: /添加/ }).click();
    await screen.getByRole('button', { name: 'submit-operation' }).click();
    await expect.element(screen.getByText('New task')).toBeInTheDocument();

    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await new Promise((resolve) => setTimeout(resolve, 300));

    // A refetch would bring back the regenerated list without the new task
    expect(service.queryFakeList).toHaveBeenCalledTimes(1);
    await expect.element(screen.getByText('New task')).toBeInTheDocument();
  });
});
