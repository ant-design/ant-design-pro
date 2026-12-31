import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import ProportionSales from './ProportionSales';

// The chart is not needed to check the card head
vi.mock('@ant-design/plots', () => ({ Pie: () => null }));

describe('ProportionSales', () => {
  it.each([320, 390, 1440])(
    'keeps the title clear of the channel switch at %ipx',
    async (width) => {
      await page.viewport(width, 800);
      const { container } = await render(
        <ProportionSales
          loading={false}
          renderDropdownGroup={() => <span>...</span>}
          salesType="all"
          salesPieData={[]}
        />,
      );
      const find = (selector: string) => {
        const element = container.querySelector(selector);
        if (!element) throw new Error(`${selector} not found`);
        return element;
      };
      // Measure the text: the title element itself is wider than its text
      const range = document.createRange();
      range.selectNodeContents(find('.ant-card-head-title'));
      const title = range.getBoundingClientRect();
      const channels = find('.ant-segmented').getBoundingClientRect();
      const head = find('.ant-card-head').getBoundingClientRect();

      expect(channels.left >= title.right || channels.top >= title.bottom).toBe(
        true,
      );
      expect(channels.left).toBeGreaterThanOrEqual(head.left);
      expect(channels.right).toBeLessThanOrEqual(head.right);
    },
  );
});
