import 'dotenv/config';
import path from 'path';
import { NativeConnection, Worker } from '@temporalio/worker';
import { config } from '../config';
import { logger } from '../logger';
import * as activities from './activities';

async function run() {
  const connection = await NativeConnection.connect({
    address: config.TEMPORAL_ADDRESS,
  });

  const worker = await Worker.create({
    connection,
    namespace: config.TEMPORAL_NAMESPACE,
    taskQueue: config.TEMPORAL_TASK_QUEUE,
    workflowsPath: path.join(__dirname, 'workflows'),
    activities,
    bundlerOptions: {
      ignoreModules: ['fs', 'path', 'crypto'],
    },
  });

  logger.info(
    { taskQueue: config.TEMPORAL_TASK_QUEUE, address: config.TEMPORAL_ADDRESS },
    'Temporal worker started',
  );

  await worker.run();
}

run().catch((err) => {
  logger.fatal({ err }, 'Temporal worker failed');
  process.exit(1);
});
