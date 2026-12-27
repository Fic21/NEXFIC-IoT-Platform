#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b1d1c3f8d3e779bf8b754ccd8c9de554a84532254822a1254fe4f475b806ba26/contract';
import startContract from '../../snapshots/b1d1c3f8d3e779bf8b754ccd8c9de554a84532254822a1254fe4f475b806ba26/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bf7655afee1bc752664d3fcbe2aa92de388b66649d1ac0c1407ec6c1bea594ee/contract';
import endContract from '../../snapshots/bf7655afee1bc752664d3fcbe2aa92de388b66649d1ac0c1407ec6c1bea594ee/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'dashboard_layouts',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('layout_config', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('name', 'character varying(120)', {
            notNull: true,
            default: lit('Default'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'device_parameters',
        column: col('data_category', 'character varying(30)', {
          notNull: true,
          default: lit('telemetry'),
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'rest_api_endpoints',
        column: col('field_mappings', 'json', { codecRef: { codecId: 'pg/json@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'dashboard_layouts',
        constraint: 'dashboard_layouts_user_device_key',
        columns: ['user_id', 'device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'dashboard_layouts',
        index: 'dashboard_layouts_device_id_idx',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'dashboard_layouts',
        index: 'dashboard_layouts_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'dashboard_layouts',
        foreignKey: {
          name: 'dashboard_layouts_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'dashboard_layouts',
        foreignKey: {
          name: 'dashboard_layouts_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
