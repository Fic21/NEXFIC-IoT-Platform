import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

const connection = new URL('postgresql://localhost');

connection.hostname = process.env.PGHOST!;
connection.port = process.env.PGPORT || '5432';
connection.username = process.env.PGUSER!;
connection.password = process.env.PGPASSWORD!;
connection.pathname = `/${process.env.PGDATABASE}`;

export const contract = contractFromJson<Contract>(contractJson);

export const db = postgres({
  contract,
  url: connection.toString(),
});
