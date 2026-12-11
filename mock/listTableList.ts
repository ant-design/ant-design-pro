import { parse } from 'node:url';
import dayjs from 'dayjs';
import type { Request, Response } from 'express';

// mock tableListDataSource
const genList = (current: number, pageSize: number) => {
  const tableListDataSource: API.RuleListItem[] = [];

  for (let i = 0; i < pageSize; i += 1) {
    const index = (current - 1) * 10 + i;
    tableListDataSource.push({
      key: index,
      disabled: i % 6 === 0,
      href: 'https://ant.design',
      avatar: [
        'https://gw.alipayobjects.com/zos/rmsportal/eeHMaZBwmTvLdIwMfBpg.png',
        'https://gw.alipayobjects.com/zos/rmsportal/udxAbMEhpwthVVcjLXik.png',
      ][i % 2],
      name: `TradeCode ${index}`,
      owner: '曲丽丽',
      desc: '这是一段描述',
      callNo: Math.floor(Math.random() * 1000),
      status: Math.floor(Math.random() * 10) % 4,
      updatedAt: dayjs().format('YYYY-MM-DD'),
      createdAt: dayjs().format('YYYY-MM-DD'),
      progress: Math.ceil(Math.random() * 100),
    });
  }
  tableListDataSource.reverse();
  return tableListDataSource;
};

let tableListDataSource = genList(1, 100);

function getRule(req: Request, res: Response, url?: string) {
  const requestUrl = typeof url === 'string' && url ? url : req.url;
  const { name, filter, sorter } = parse(requestUrl, true).query;
  const current = Math.max(1, Number.parseInt(String(req.query.current), 10) || 1);
  const pageSize = Math.max(1, Number.parseInt(String(req.query.pageSize), 10) || 10);
  let dataSource = [...tableListDataSource];

  if (typeof name === 'string' && name) {
    dataSource = dataSource.filter((item) => item.name?.includes(name));
  }
  if (typeof filter === 'string' && filter) {
    const filters = Object.entries(JSON.parse(filter) as Record<string, string[] | null>);
    dataSource = dataSource.filter((item) =>
      filters.every(([key, values]) =>
        !values?.length || values.includes(String(item[key as keyof API.RuleListItem])),
      ),
    );
  }
  if (typeof sorter === 'string' && sorter) {
    const sorters = Object.entries(JSON.parse(sorter)) as [keyof API.RuleListItem, string][];
    dataSource.sort((prev, next) => {
      for (const [key, order] of sorters) {
        const left = prev[key];
        const right = next[key];
        let comparison = 0;
        if (typeof left === 'number' && typeof right === 'number') {
          comparison = left - right;
        } else if (typeof left === 'string' && typeof right === 'string') {
          comparison = left.localeCompare(right);
        }
        if (comparison !== 0) return order === 'descend' ? -comparison : comparison;
      }
      return 0;
    });
  }
  const start = (current - 1) * pageSize;
  const result = {
    data: dataSource.slice(start, start + pageSize),
    total: dataSource.length,
    success: true,
    pageSize,
    current,
  };

  return res.json(result);
}

function postRule(req: Request, res: Response, u: string, b: Request) {
  const body = b?.body || req.body;
  const { method, name, desc, key } = body;

  switch (method) {
    case 'delete':
      tableListDataSource = tableListDataSource.filter((item) => key.indexOf(item.key) === -1);
      break;
    case 'post':
      (() => {
        const i = Math.ceil(Math.random() * 10000);
        const newRule: API.RuleListItem = {
          key: tableListDataSource.length,
          href: 'https://ant.design',
          avatar: [
            'https://gw.alipayobjects.com/zos/rmsportal/eeHMaZBwmTvLdIwMfBpg.png',
            'https://gw.alipayobjects.com/zos/rmsportal/udxAbMEhpwthVVcjLXik.png',
          ][i % 2],
          name,
          owner: '曲丽丽',
          desc,
          callNo: Math.floor(Math.random() * 1000),
          status: Math.floor(Math.random() * 10) % 2,
          updatedAt: dayjs().format('YYYY-MM-DD'),
          createdAt: dayjs().format('YYYY-MM-DD'),
          progress: Math.ceil(Math.random() * 100),
        };
        tableListDataSource.unshift(newRule);
        return res.json(newRule);
      })();
      return;

    case 'update':
      (() => {
        let newRule = {};
        tableListDataSource = tableListDataSource.map((item) => {
          if (item.key === key) {
            newRule = { ...item, desc, name };
            return { ...item, desc, name };
          }
          return item;
        });
        return res.json(newRule);
      })();
      return;
    default:
      break;
  }

  const result = {
    list: tableListDataSource,
    pagination: {
      total: tableListDataSource.length,
    },
  };

  res.json(result);
}

export default {
  'GET /api/rule': getRule,
  'POST /api/rule': postRule,
};
