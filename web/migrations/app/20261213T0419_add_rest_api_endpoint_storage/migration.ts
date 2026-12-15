#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b1d1c3f8d3e779bf8b754ccd8c9de554a84532254822a1254fe4f475b806ba26/contract';
import endContract from '../../snapshots/b1d1c3f8d3e779bf8b754ccd8c9de554a84532254822a1254fe4f475b806ba26/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d3b480c2651bb9fd2b7fe44de288dda93f9548aecd6270a27da735c39454fce4/contract';
import startContract from '../../snapshots/d3b480c2651bb9fd2b7fe44de288dda93f9548aecd6270a27da735c39454fce4/contract.json' with { type: 'json' };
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
        table: 'rest_api_endpoint_data',
        columns: [
          col('collected_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('endpoint_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('payload', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'rest_api_endpoint_events',
        columns: [
          col('endpoint_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('event_type', 'character varying(80)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('occurred_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('payload', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('received_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('severity', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'rest_api_endpoint_history',
        columns: [
          col('collected_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('endpoint_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('payload', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'rest_api_endpoints',
        column: col('data_category', 'character varying(30)', {
          notNull: true,
          default: lit('telemetry'),
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'rest_api_endpoints',
        column: col('history_enabled', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'rest_api_endpoints',
        column: col('is_required', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'rest_api_endpoint_data',
        constraint: 'rest_api_endpoint_data_endpoint_id_key',
        columns: ['endpoint_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoint_events',
        index: 'rest_api_endpoint_events_endpoint_id_idx_efab6ef5',
        columns: ['endpoint_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoint_events',
        index: 'rest_api_endpoint_events_endpoint_received_idx_82b296b3',
        columns: ['endpoint_id', 'received_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoint_history',
        index: 'rest_api_endpoint_history_endpoint_collected_idx_6dcc9164',
        columns: ['endpoint_id', 'collected_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoint_history',
        index: 'rest_api_endpoint_history_endpoint_id_idx_efab6ef5',
        columns: ['endpoint_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_endpoint_data',
        foreignKey: {
          name: 'rest_api_endpoint_data_endpoint_id_fkey',
          columns: ['endpoint_id'],
          references: { schema: 'public', table: 'rest_api_endpoints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_endpoint_events',
        foreignKey: {
          name: 'rest_api_endpoint_events_endpoint_id_fkey',
          columns: ['endpoint_id'],
          references: { schema: 'public', table: 'rest_api_endpoints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_endpoint_history',
        foreignKey: {
          name: 'rest_api_endpoint_history_endpoint_id_fkey',
          columns: ['endpoint_id'],
          references: { schema: 'public', table: 'rest_api_endpoints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
