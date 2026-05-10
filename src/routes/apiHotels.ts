import { Router } from 'express';
import { z } from 'zod';
import { WorkflowFailedError } from '@temporalio/client';
import { HttpError } from '../middleware/errorHandler';
import { runHotelOffersWorkflow } from '../services/temporalService';
import {
  filterOffersByPriceRange,
  saveMergedOffers,
} from '../services/redisStore';
import { logger } from '../logger';
import {
  isRedisUnavailableError,
  isTemporalUnavailableError,
} from '../utils/connectionErrors';

const router = Router();

const querySchema = z
  .object({
    city: z.string().min(1, 'city is required'),
    minPrice: z.coerce.number().optional(),
    maxPrice: z.coerce.number().optional(),
  })
  .superRefine((q, ctx) => {
    const hasMin = q.minPrice !== undefined;
    const hasMax = q.maxPrice !== undefined;
    if (hasMin !== hasMax) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'minPrice and maxPrice must be provided together',
      });
    }
    if (hasMin && hasMax && q.minPrice! > q.maxPrice!) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'minPrice cannot be greater than maxPrice',
      });
    }
  });

router.get('/hotels', async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid query', parsed.error.flatten());
    }
    const { city, minPrice, maxPrice } = parsed.data;

    let merged;
    try {
      merged = await runHotelOffersWorkflow(city);
    } catch (err) {
      if (err instanceof WorkflowFailedError) {
        logger.error({ cause: err.cause }, 'Workflow failed');
        throw new HttpError(
          502,
          'Hotel orchestration failed',
          err.cause instanceof Error ? err.cause.message : String(err.cause),
        );
      }
      if (isTemporalUnavailableError(err)) {
        throw new HttpError(
          503,
          'Temporal is not reachable (workflows cannot run)',
          {
            hint: 'Start Temporal, then run the worker: npm run infra  (wait ~1 min)  →  npm run dev:worker',
            cause: err instanceof Error ? err.message : String(err),
          },
        );
      }
      throw err;
    }

    try {
      await saveMergedOffers(city, merged);
    } catch (err) {
      if (isRedisUnavailableError(err)) {
        throw new HttpError(
          503,
          'Redis is not reachable',
          {
            hint: 'Start Redis: npm run infra   or   docker compose up -d redis',
            cause: err instanceof Error ? err.message : String(err),
          },
        );
      }
      throw err;
    }

    if (minPrice !== undefined && maxPrice !== undefined) {
      const filtered = await filterOffersByPriceRange(
        city,
        minPrice,
        maxPrice,
      );
      res.json(filtered);
      return;
    }

    res.json(merged);
  } catch (e) {
    next(e);
  }
});

export const apiHotelsRouter = router;
