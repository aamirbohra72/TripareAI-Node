import pino from 'pino';
import { config } from './config';

export const logger = pino({
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: ['req.headers.authorization'],
  base: { service: 'hotel-offer-orchestrator' },
});

export function createActivityLogger(activityName: string) {
  return logger.child({ temporalActivity: activityName });
}
