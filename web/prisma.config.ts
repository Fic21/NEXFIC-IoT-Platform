import 'dotenv/config';
import { definePrismaConfig } from '@prisma/cli-engine';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

const connection = new URL('postgresql://localhost');

connection.hostname = process.env.PGHOST!;
connection.port = process.env.PGPORT || '5432';
connection.username = process.env.PGUSER!;
connection.password = process.env.PGPASSWORD!;
connection.pathname = `/${process.env.PGDATABASE}`;

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: connection.toString(),
    },
  }),
});
