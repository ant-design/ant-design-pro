import type { Request, Response } from 'express';
import { fakeList } from './utils';

function getFakeList(req: Request, res: Response) {
  const params: any = req.query;

  const count = params.count * 1 || 20;
  const start = params.start * 1;

  const result = fakeList(count, start);
  return res.json({
    data: {
      list: result,
    },
  });
}

export default {
  'GET /api/fake_list': getFakeList,
};