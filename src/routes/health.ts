import { Router } from 'express';
import axios from 'axios';
import { Connection } from '@temporalio/client';
import { config } from '../config';
import { pingRedis } from '../services/redisStore';

const router = Router();

router.get('/health', async (_req, res) => {
  const suppliers: Record<string, { ok: boolean; status?: number }> = {};

  for (const [key, path] of [
    ['supplierA', '/supplierA/hotels?city=delhi'],
    ['supplierB', '/supplierB/hotels?city=delhi'],
  ] as const) {
    try {
      const url = `${config.APP_BASE_URL.replace(/\/$/, '')}${path}`;
      const r = await axios.get(url, {
        timeout: 3000,
        validateStatus: () => true,
      });
      suppliers[key] = { ok: r.status >= 200 && r.status < 300, status: r.status };
    } catch {
      suppliers[key] = { ok: false };
    }
  }

  let temporalOk = false;
  try {
    const c = await Connection.connect({
      address: config.TEMPORAL_ADDRESS,
    });
    temporalOk = true;
    await c.close();
  } catch {
    temporalOk = false;
  }

  const redisOk = await pingRedis();

  const ok =
    suppliers.supplierA?.ok &&
    suppliers.supplierB?.ok &&
    temporalOk &&
    redisOk;

  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    checks: {
      suppliers,
      temporal: { ok: temporalOk },
      redis: { ok: redisOk },
    },
  });
});

export const healthRouter = router;
