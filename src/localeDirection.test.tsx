import { Dropdown } from 'antd';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';

const mocks = vi.hoisted(() => ({ locale: 'en-US' }));

vi.mock('@umijs/max', () => ({
  getLocale: () => mocks.locale,
  history: {
    location: { pathname: '/', search: '', hash: '' },
    replace: vi.fn(),
  },
  Link: ({ children }: any) => children,
}));

vi.mock('@/services/ant-design-pro/api', () => ({ currentUser: vi.fn() }));

vi.mock('@/components', () => ({
  AvatarDropdown: () => null,
  DocLink: () => null,
  ErrorBoundary: ({ children }: any) => children,
  Footer: () => null,
  LangDropdown: () => null,
  OfflineBanner: () => null,
  VersionDropdown: () => null,
}));

vi.mock('@ant-design/pro-components', () => ({ SettingDrawer: () => null }));
vi.mock('@ant-design/icons', () => ({ LinkOutlined: () => null }));
vi.mock('./requestErrorConfig', () => ({ errorConfig: {} }));
vi.mock('../config/defaultSettings', () => ({
  default: { navTheme: 'light' },
}));

import { rootContainer } from './app';

const switchLocale = async (locale: string) => {
  mocks.locale = locale;
  // umi's setLocale(lang, false) dispatches this instead of reloading.
  window.dispatchEvent(new Event('languagechange'));
  await vi.waitFor(() => expect(document.documentElement.lang).toBe(locale));
};

describe('locale switching without reload', () => {
  const root = document.documentElement;
  let savedLang: string | null;
  let savedDir: string | null;

  beforeEach(() => {
    savedLang = root.getAttribute('lang');
    savedDir = root.getAttribute('dir');
    mocks.locale = 'en-US';
  });

  afterEach(() => {
    for (const [name, value] of [
      ['lang', savedLang],
      ['dir', savedDir],
    ] as const) {
      if (value === null) {
        root.removeAttribute(name);
      } else {
        root.setAttribute(name, value);
      }
    }
  });

  it('keeps the real lang, flips dir and the popup direction, and flips back', async () => {
    await render(
      rootContainer(
        <Dropdown open menu={{ items: [{ key: 'a', label: 'Item' }] }}>
          <button type="button">Open</button>
        </Dropdown>,
      ),
    );

    const popup = () => document.body.querySelector('.ant-dropdown');
    const expectState = (lang: string, dir: string, rtl: boolean) => {
      expect(root.lang).toBe(lang);
      expect(root.dir).toBe(dir);
      expect(popup()).not.toBeNull();
      expect(popup()?.classList.contains('ant-dropdown-rtl')).toBe(rtl);
    };

    await vi.waitFor(() => expectState('en-US', 'ltr', false));

    await switchLocale('ar-EG');
    await vi.waitFor(() => expectState('ar-EG', 'rtl', true));

    await switchLocale('en-US');
    await vi.waitFor(() => expectState('en-US', 'ltr', false));
  });
});
