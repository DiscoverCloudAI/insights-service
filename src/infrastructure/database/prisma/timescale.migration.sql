-- Run AFTER prisma migrate deploy
-- Converts the three tables into TimescaleDB hypertables

-- Cost records — partition by periodStart, 1 month chunks
SELECT create_hypertable(
  'cost_records',
  'period_start',
  chunk_time_interval => INTERVAL '1 month',
  if_not_exists => TRUE
);

-- Resource records — partition by recordedAt, 1 week chunks
SELECT create_hypertable(
  'resource_records',
  'recorded_at',
  chunk_time_interval => INTERVAL '1 week',
  if_not_exists => TRUE
);

-- Compression policy — compress cost chunks older than 3 months
ALTER TABLE cost_records SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'cloud_account_id, service, region'
);
SELECT add_compression_policy('cost_records', INTERVAL '3 months');

-- Retention policy — drop cost data older than 2 years
SELECT add_retention_policy('cost_records', INTERVAL '2 years');

-- Retention policy — drop resource snapshots older than 6 months
SELECT add_retention_policy('resource_records', INTERVAL '6 months');