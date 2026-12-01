#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/e62a6e7921a64a2425ffc37f530ff2d5f05bdc52c2dd98a8a30ebc75f91bbec7/contract';
import endContract from '../../snapshots/e62a6e7921a64a2425ffc37f530ff2d5f05bdc52c2dd98a8a30ebc75f91bbec7/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'alert_assignments',
        columns: [
          col('alert_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('assigned_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('assigned_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'alert_events',
        columns: [
          col('actor_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('alert_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('details', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('event_type', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'alert_notifications',
        columns: [
          col('alert_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('channel', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('read_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('sent_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('status', 'character varying(20)', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'alert_rules',
        columns: [
          col('category', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('condition', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('configuration', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('created_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('device_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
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
          col('parameter_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('severity', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('threshold', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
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
        table: 'alerts',
        columns: [
          col('acknowledged_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('acknowledged_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('category', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('connection_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('device_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('fingerprint', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('first_seen_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('last_seen_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('message', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('occurrence_count', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('resolved_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('resolved_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('rule_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('severity', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('status', 'character varying(20)', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('title', 'character varying(180)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 180 } },
          }),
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
        table: 'connection_events',
        columns: [
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('details', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('event_type', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('message', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'connection_secrets',
        columns: [
          col('authentication_tag', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ciphertext', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('key_version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('nonce', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('secret_type', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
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
        table: 'device_connections',
        columns: [
          col('connection_status', 'character varying(20)', {
            notNull: true,
            default: lit('unknown'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('deleted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('deleted_by_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('deletion_reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('last_attempt_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('last_connected_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('last_error', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('protocol', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('retry_count', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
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
        table: 'device_parameter_sources',
        columns: [
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('external_key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('is_primary', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('parameter_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('priority', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('source_type', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'device_parameter_states',
        columns: [
          col('boolean_value', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('numeric_value', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('parameter_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quality', 'character varying(20)', {
            notNull: true,
            default: lit('unknown'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('recorded_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('string_value', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
        table: 'device_parameters',
        columns: [
          col('code', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('data_type', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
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
          col('unit', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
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
        table: 'device_telemetry',
        columns: [
          col('boolean_value', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('connection_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('numeric_value', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('parameter_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quality', 'character varying(20)', {
            notNull: true,
            default: lit('good'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('recorded_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('source_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('string_value', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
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
          col('location', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('manufacturer', 'character varying(120)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('model', 'character varying(120)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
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
        table: 'modbus_configurations',
        columns: [
          col('baud_rate', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('byte_order', 'character varying(10)', {
            notNull: true,
            default: lit('ABCD'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('data_bits', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('host', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('parity', 'character varying(10)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('port', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('serial_port', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('stop_bits', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('timeout_ms', 'int4', {
            notNull: true,
            default: lit(3000),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('transport', 'character varying(10)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('unit_id', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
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
        table: 'modbus_parameter_mappings',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('register_mapping_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('source_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'modbus_register_mappings',
        columns: [
          col('address', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('data_type', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('function_code', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('polling_interval_ms', 'int4', {
            notNull: true,
            default: lit(5000),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('register_count', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('scale', 'float8', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('value_offset', 'float8', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/float8@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'mqtt_configurations',
        columns: [
          col('broker_host', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('broker_port', 'int4', {
            notNull: true,
            default: lit(1883),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('clean_session', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('client_id', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('keep_alive_seconds', 'int4', {
            notNull: true,
            default: lit(60),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('protocol_version', 'character varying(10)', {
            notNull: true,
            default: lit('3.1.1'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('tls_enabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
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
        table: 'mqtt_parameter_mappings',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('json_path', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('source_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('topic_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('value_field', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'mqtt_topics',
        columns: [
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('direction', 'character varying(10)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('payload_format', 'character varying(30)', {
            notNull: true,
            default: lit('json'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('qos', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('topic', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'permission_audit_logs',
        columns: [
          col('action', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('actor_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('permission_code', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('target_user_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'permission_audit_logs_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'permissions',
        columns: [
          col('code', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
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
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'permissions_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'rest_api_configurations',
        columns: [
          col('auth_type', 'character varying(30)', {
            notNull: true,
            default: lit('none'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('base_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('default_headers', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('timeout_ms', 'int4', {
            notNull: true,
            default: lit(10000),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('verify_tls', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'rest_api_endpoints',
        columns: [
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('enabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('method', 'character varying(10)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('name', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('polling_interval_ms', 'int4', {
            notNull: true,
            default: lit(5000),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('query_parameters', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('request_body', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('request_headers', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('response_format', 'character varying(30)', {
            notNull: true,
            default: lit('json'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('response_path', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
        table: 'rest_api_parameter_mappings',
        columns: [
          col('created_at', 'timestamptz(6)', {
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
          col('json_path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('source_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('value_transform', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'telemetry_raw',
        columns: [
          col('connection_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('payload', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('payload_format', 'character varying(20)', {
            notNull: true,
            default: lit('json'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('received_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('source_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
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
      this.createTable({
        schema: 'public',
        table: 'user_permissions',
        columns: [
          col('granted_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('granted_by', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('permission_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'permission_id'], { name: 'user_permissions_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('name', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('password_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'character varying(20)', {
            notNull: true,
            default: lit('user'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'users_pkey' })],
      }),
      this.addUnique({
        schema: 'public',
        table: 'alert_assignments',
        constraint: 'alert_assignments_alert_user_key',
        columns: ['alert_id', 'user_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'alerts',
        constraint: 'alerts_fingerprint_key',
        columns: ['fingerprint'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'connection_secrets',
        constraint: 'connection_secrets_connection_type_key',
        columns: ['connection_id', 'secret_type'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_parameter_sources',
        constraint: 'parameter_sources_parameter_connection_key',
        columns: ['parameter_id', 'connection_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_parameter_states',
        constraint: 'device_parameter_states_parameter_id_key',
        columns: ['parameter_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_parameters',
        constraint: 'device_parameters_device_code_key',
        columns: ['device_id', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'devices',
        constraint: 'devices_device_key_key',
        columns: ['device_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'modbus_configurations',
        constraint: 'modbus_configurations_connection_id_key',
        columns: ['connection_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'modbus_parameter_mappings',
        constraint: 'modbus_parameter_mappings_source_register_key',
        columns: ['source_id', 'register_mapping_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'mqtt_configurations',
        constraint: 'mqtt_configurations_connection_id_key',
        columns: ['connection_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'mqtt_parameter_mappings',
        constraint: 'mqtt_parameter_mappings_source_id_key',
        columns: ['source_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'mqtt_topics',
        constraint: 'mqtt_topics_configuration_topic_direction_key',
        columns: ['configuration_id', 'topic', 'direction'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'permissions',
        constraint: 'permissions_code_key',
        columns: ['code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'rest_api_configurations',
        constraint: 'rest_api_configurations_connection_id_key',
        columns: ['connection_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'rest_api_parameter_mappings',
        constraint: 'rest_api_parameter_mappings_source_id_key',
        columns: ['source_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_assignments',
        index: 'alert_assignments_alert_id_idx_331211af',
        columns: ['alert_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_assignments',
        index: 'alert_assignments_assigned_by_idx_d0f852df',
        columns: ['assigned_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_assignments',
        index: 'alert_assignments_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_events',
        index: 'alert_events_actor_user_id_idx_c46ca325',
        columns: ['actor_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_events',
        index: 'alert_events_alert_created_idx_a5845fd3',
        columns: ['alert_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_events',
        index: 'alert_events_alert_id_idx_331211af',
        columns: ['alert_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_notifications',
        index: 'alert_notifications_alert_id_idx_331211af',
        columns: ['alert_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_notifications',
        index: 'alert_notifications_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_notifications',
        index: 'alert_notifications_user_status_idx_ad5e5afd',
        columns: ['user_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_rules',
        index: 'alert_rules_creator_user_id_idx_764eade2',
        columns: ['created_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_rules',
        index: 'alert_rules_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_rules',
        index: 'alert_rules_parameter_id_idx_9bace73b',
        columns: ['parameter_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_acknowledged_by_idx_533f4958',
        columns: ['acknowledged_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_device_last_seen_idx_443149af',
        columns: ['device_id', 'last_seen_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_resolved_by_idx_c409382f',
        columns: ['resolved_by_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_rule_id_idx_ca14ef35',
        columns: ['rule_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alerts',
        index: 'alerts_status_severity_idx_93ebab5d',
        columns: ['status', 'severity'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'connection_events',
        index: 'connection_events_connection_created_idx_443a6920',
        columns: ['connection_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'connection_events',
        index: 'connection_events_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'connection_secrets',
        index: 'connection_secrets_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_connections',
        index: 'device_connections_deleted_at_idx_4179a3b2',
        columns: ['deleted_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_connections',
        index: 'device_connections_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_connections',
        index: 'device_connections_protocol_idx_ccac2c0a',
        columns: ['protocol'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_connections',
        index: 'device_connections_status_idx_c89d8ede',
        columns: ['connection_status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_parameter_sources',
        index: 'device_parameter_sources_parameter_id_idx_9bace73b',
        columns: ['parameter_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_parameter_sources',
        index: 'parameter_sources_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_parameter_sources',
        index: 'parameter_sources_priority_idx_46bc21cc',
        columns: ['parameter_id', 'priority'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_parameter_states',
        index: 'parameter_states_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_parameters',
        index: 'device_parameters_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_device_recorded_idx_c1f79609',
        columns: ['device_id', 'recorded_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_parameter_id_idx_9bace73b',
        columns: ['parameter_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_parameter_recorded_idx_f3c674c9',
        columns: ['parameter_id', 'recorded_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_telemetry',
        index: 'device_telemetry_source_id_idx_b2d19e21',
        columns: ['source_id'],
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
        table: 'modbus_parameter_mappings',
        index: 'modbus_parameter_mappings_register_id_idx_0a94c78f',
        columns: ['register_mapping_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'modbus_parameter_mappings',
        index: 'modbus_parameter_mappings_source_id_idx_b2d19e21',
        columns: ['source_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'modbus_register_mappings',
        index: 'modbus_register_mappings_configuration_id_idx_d78def57',
        columns: ['configuration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'mqtt_parameter_mappings',
        index: 'mqtt_parameter_mappings_topic_id_idx_334b0e8b',
        columns: ['topic_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'mqtt_topics',
        index: 'mqtt_topics_configuration_id_idx_d78def57',
        columns: ['configuration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'permission_audit_logs',
        index: 'permission_audit_logs_actor_user_id_idx_c46ca325',
        columns: ['actor_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'permission_audit_logs',
        index: 'permission_audit_logs_target_user_id_idx_cc615011',
        columns: ['target_user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoints',
        index: 'rest_api_endpoints_configuration_id_idx_d78def57',
        columns: ['configuration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_endpoints',
        index: 'rest_api_endpoints_enabled_idx_7f014af8',
        columns: ['enabled'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rest_api_parameter_mappings',
        index: 'rest_parameter_mappings_endpoint_id_idx_efab6ef5',
        columns: ['endpoint_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'telemetry_raw',
        index: 'telemetry_raw_connection_id_idx_6326007a',
        columns: ['connection_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'telemetry_raw',
        index: 'telemetry_raw_connection_received_idx_b1c80235',
        columns: ['connection_id', 'received_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'telemetry_raw',
        index: 'telemetry_raw_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'telemetry_raw',
        index: 'telemetry_raw_device_received_idx_6e1d2cee',
        columns: ['device_id', 'received_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'telemetry_raw',
        index: 'telemetry_raw_source_id_idx_b2d19e21',
        columns: ['source_id'],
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
      this.createIndex({
        schema: 'public',
        table: 'user_permissions',
        index: 'user_permissions_granted_by_idx_79ebc814',
        columns: ['granted_by'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_permissions',
        index: 'user_permissions_permission_id_idx_909cec36',
        columns: ['permission_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_permissions',
        index: 'user_permissions_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_assignments',
        foreignKey: {
          name: 'alert_assignments_alert_id_fkey',
          columns: ['alert_id'],
          references: { schema: 'public', table: 'alerts', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_assignments',
        foreignKey: {
          name: 'alert_assignments_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_assignments',
        foreignKey: {
          name: 'alert_assignments_assigned_by_user_id_fkey',
          columns: ['assigned_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_events',
        foreignKey: {
          name: 'alert_events_alert_id_fkey',
          columns: ['alert_id'],
          references: { schema: 'public', table: 'alerts', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_events',
        foreignKey: {
          name: 'alert_events_actor_user_id_fkey',
          columns: ['actor_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_notifications',
        foreignKey: {
          name: 'alert_notifications_alert_id_fkey',
          columns: ['alert_id'],
          references: { schema: 'public', table: 'alerts', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_notifications',
        foreignKey: {
          name: 'alert_notifications_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_rules',
        foreignKey: {
          name: 'alert_rules_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_rules',
        foreignKey: {
          name: 'alert_rules_parameter_id_fkey',
          columns: ['parameter_id'],
          references: { schema: 'public', table: 'device_parameters', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_rules',
        foreignKey: {
          name: 'alert_rules_creator_user_id_fkey',
          columns: ['created_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alerts',
        foreignKey: {
          name: 'alerts_rule_id_fkey',
          columns: ['rule_id'],
          references: { schema: 'public', table: 'alert_rules', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alerts',
        foreignKey: {
          name: 'alerts_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alerts',
        foreignKey: {
          name: 'alerts_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alerts',
        foreignKey: {
          name: 'alerts_acknowledged_by_user_id_fkey',
          columns: ['acknowledged_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alerts',
        foreignKey: {
          name: 'alerts_resolved_by_user_id_fkey',
          columns: ['resolved_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'connection_events',
        foreignKey: {
          name: 'connection_events_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'connection_secrets',
        foreignKey: {
          name: 'connection_secrets_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_connections',
        foreignKey: {
          name: 'device_connections_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_parameter_sources',
        foreignKey: {
          name: 'parameter_sources_parameter_id_fkey',
          columns: ['parameter_id'],
          references: { schema: 'public', table: 'device_parameters', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_parameter_sources',
        foreignKey: {
          name: 'parameter_sources_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_parameter_states',
        foreignKey: {
          name: 'parameter_states_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_parameter_states',
        foreignKey: {
          name: 'parameter_states_parameter_id_fkey',
          columns: ['parameter_id'],
          references: { schema: 'public', table: 'device_parameters', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_parameters',
        foreignKey: {
          name: 'device_parameters_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_telemetry',
        foreignKey: {
          name: 'device_telemetry_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_telemetry',
        foreignKey: {
          name: 'device_telemetry_parameter_id_fkey',
          columns: ['parameter_id'],
          references: { schema: 'public', table: 'device_parameters', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_telemetry',
        foreignKey: {
          name: 'device_telemetry_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_telemetry',
        foreignKey: {
          name: 'device_telemetry_source_id_fkey',
          columns: ['source_id'],
          references: { schema: 'public', table: 'device_parameter_sources', columns: ['id'] },
          onDelete: 'setNull',
        },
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
        table: 'modbus_configurations',
        foreignKey: {
          name: 'modbus_configurations_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'modbus_parameter_mappings',
        foreignKey: {
          name: 'modbus_parameter_mappings_source_id_fkey',
          columns: ['source_id'],
          references: { schema: 'public', table: 'device_parameter_sources', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'modbus_parameter_mappings',
        foreignKey: {
          name: 'modbus_parameter_mappings_register_mapping_id_fkey',
          columns: ['register_mapping_id'],
          references: { schema: 'public', table: 'modbus_register_mappings', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'modbus_register_mappings',
        foreignKey: {
          name: 'modbus_register_mappings_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'modbus_configurations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mqtt_configurations',
        foreignKey: {
          name: 'mqtt_configurations_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mqtt_parameter_mappings',
        foreignKey: {
          name: 'mqtt_parameter_mappings_source_id_fkey',
          columns: ['source_id'],
          references: { schema: 'public', table: 'device_parameter_sources', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mqtt_parameter_mappings',
        foreignKey: {
          name: 'mqtt_parameter_mappings_topic_id_fkey',
          columns: ['topic_id'],
          references: { schema: 'public', table: 'mqtt_topics', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mqtt_topics',
        foreignKey: {
          name: 'mqtt_topics_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'mqtt_configurations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'permission_audit_logs',
        foreignKey: {
          name: 'permission_audit_logs_actor_user_id_fkey',
          columns: ['actor_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'permission_audit_logs',
        foreignKey: {
          name: 'permission_audit_logs_target_user_id_fkey',
          columns: ['target_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_configurations',
        foreignKey: {
          name: 'rest_api_configurations_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_endpoints',
        foreignKey: {
          name: 'rest_api_endpoints_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'rest_api_configurations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_parameter_mappings',
        foreignKey: {
          name: 'rest_parameter_mappings_source_id_fkey',
          columns: ['source_id'],
          references: { schema: 'public', table: 'device_parameter_sources', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rest_api_parameter_mappings',
        foreignKey: {
          name: 'rest_parameter_mappings_endpoint_id_fkey',
          columns: ['endpoint_id'],
          references: { schema: 'public', table: 'rest_api_endpoints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'telemetry_raw',
        foreignKey: {
          name: 'telemetry_raw_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'telemetry_raw',
        foreignKey: {
          name: 'telemetry_raw_connection_id_fkey',
          columns: ['connection_id'],
          references: { schema: 'public', table: 'device_connections', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'telemetry_raw',
        foreignKey: {
          name: 'telemetry_raw_source_id_fkey',
          columns: ['source_id'],
          references: { schema: 'public', table: 'device_parameter_sources', columns: ['id'] },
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
      this.addForeignKey({
        schema: 'public',
        table: 'user_permissions',
        foreignKey: {
          name: 'user_permissions_granted_by_fkey',
          columns: ['granted_by'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_permissions',
        foreignKey: {
          name: 'user_permissions_permission_id_fkey',
          columns: ['permission_id'],
          references: { schema: 'public', table: 'permissions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_permissions',
        foreignKey: {
          name: 'user_permissions_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
