#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/d3b480c2651bb9fd2b7fe44de288dda93f9548aecd6270a27da735c39454fce4/contract';
import endContract from '../../snapshots/d3b480c2651bb9fd2b7fe44de288dda93f9548aecd6270a27da735c39454fce4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e62a6e7921a64a2425ffc37f530ff2d5f05bdc52c2dd98a8a30ebc75f91bbec7/contract';
import startContract from '../../snapshots/e62a6e7921a64a2425ffc37f530ff2d5f05bdc52c2dd98a8a30ebc75f91bbec7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'device_connections',
        column: col('heartbeat_interval_ms', 'int4', {
          notNull: true,
          default: lit(10000),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'device_connections',
        column: col('last_seen_at', 'timestamptz(6)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'device_connections',
        column: col('offline_timeout_ms', 'int4', {
          notNull: true,
          default: lit(30000),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_connections',
        index: 'device_connections_last_seen_idx_09dbcba3',
        columns: ['last_seen_at'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
