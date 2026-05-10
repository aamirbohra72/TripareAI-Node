import { Client, Connection } from '@temporalio/client';
import { config } from '../config';
import { logger } from '../logger';
import { hotelOffersWorkflow } from '../temporal/workflows';
import type { MergedHotelOffer } from '../domain/types';

let client: Client | null = null;

function workflowIdCityKey(city: string): string {
  return city.trim().toLowerCase().replace(/[^a-z0-9-]+/gi, '-');
}

async function getClient(): Promise<Client> {
  if (!client) {
    const connection = await Connection.connect({
      address: config.TEMPORAL_ADDRESS,
    });
    client = new Client({
      connection,
      namespace: config.TEMPORAL_NAMESPACE,
    });
  }
  return client;
}

export async function runHotelOffersWorkflow(
  city: string,
): Promise<MergedHotelOffer[]> {
  const c = await getClient();
  const workflowId = `hotel-offers-${workflowIdCityKey(city)}-${Date.now()}`;
  const handle = await c.workflow.start(hotelOffersWorkflow, {
    taskQueue: config.TEMPORAL_TASK_QUEUE,
    workflowId,
    args: [city],
  });
  logger.debug({ workflowId }, 'Started hotel offers workflow');
  const result = await handle.result();
  return result;
}

export async function closeTemporalClient(): Promise<void> {
  if (client?.connection) {
    await client.connection.close();
    client = null;
  }
}
