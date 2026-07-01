/**
 * @file rabbitmq.client.ts
 * @description Initialization and configuration of the RabbitMQ client instance for the Insights Service.
 */

import { RabbitMQClient, getEnv } from '@discover-cloud/shared';

const rabbitMqUrl = getEnv('RABBITMQ_URL');

export const mqClient = new RabbitMQClient(rabbitMqUrl);
