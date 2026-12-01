#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0eff9b188de35fade6c722d8e9c644f8e2669b2ff627edcd90a48b84c5bf0d2e/contract';
import startContract from '../../snapshots/0eff9b188de35fade6c722d8e9c644f8e2669b2ff627edcd90a48b84c5bf0d2e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/aed16e6b0d341bfba68de5b74b93d50bff1746b48220e91d410d52393883222f/contract';
import endContract from '../../snapshots/aed16e6b0d341bfba68de5b74b93d50bff1746b48220e91d410d52393883222f/contract.json' with { type: 'json' };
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
        table: 'devices',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('device_key', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('device_type', 'character varying(80)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('owner_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'character varying(20)', {
            notNull: true,
            default: lit('offline'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'devices_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_activity_logs',
        columns: [
          col('action', 'character varying(50)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('ip_address', 'character varying(45)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 45 } },
          }),
          col('user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'user_activity_logs_pkey' })],
      }),
      this.addUnique({
        schema: 'public',
        table: 'devices',
        constraint: 'devices_device_key_key',
        columns: ['device_key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'devices',
        index: 'devices_owner_user_id_idx_89229f56',
        columns: ['owner_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'devices',
        index: 'devices_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_activity_logs',
        index: 'user_activity_logs_action_idx_cd0d2116',
        columns: ['action'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_activity_logs',
        index: 'user_activity_logs_user_id_created_at_idx_b562028f',
        columns: ['user_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_activity_logs',
        index: 'user_activity_logs_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'devices',
        foreignKey: {
          name: 'devices_owner_user_id_fkey',
          columns: ['owner_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_activity_logs',
        foreignKey: {
          name: 'user_activity_logs_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
