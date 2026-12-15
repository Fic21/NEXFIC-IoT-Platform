]633;E;echo "# NEXFIC IoT Platform - Project Structure";7c6a5f98-9914-44df-b184-34f6b2f6bbd1]633;C# NEXFIC IoT Platform - Project Structure
Generated: Fri 11 Dec 2026 07:03:03 PM WIB
```text
.
├── compose.yaml
├── database
│   └── compose.yaml
├── database_schema.sql
├── .gitignore
├── package.json
├── package-lock.json
├── PROJECT_STRUCTURE.md
├── web
│   ├── .agents
│   │   └── skills
│   │       ├── prisma-composer-core-concepts
│   │       │   └── SKILL.md
│   │       └── prisma-platform-core-concepts
│   │           └── SKILL.md
│   ├── AGENTS.md
│   ├── .claude
│   │   └── skills
│   │       ├── prisma-composer-core-concepts
│   │       │   └── SKILL.md
│   │       └── prisma-platform-core-concepts
│   │           └── SKILL.md
│   ├── .cursor
│   │   └── skills
│   │       ├── prisma-composer-core-concepts
│   │       │   └── SKILL.md
│   │       └── prisma-platform-core-concepts
│   │           └── SKILL.md
│   ├── .devin
│   │   └── skills
│   │       ├── prisma-composer-core-concepts
│   │       │   └── SKILL.md
│   │       └── prisma-platform-core-concepts
│   │           └── SKILL.md
│   ├── Dockerfile
│   ├── eslint.config.mjs
│   ├── .gitattributes
│   ├── .gitignore
│   ├── migrations
│   │   ├── app
│   │   │   ├── 20261129T0707_baseline
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   ├── 20261129T0708_add_permissions
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   ├── 20261129T1441_add_device_platform
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   ├── 20261129T1503_reconcile_existing_database
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   ├── 20261129T1510_add_nexfic_device_platform
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   ├── 20261129T1553_baseline_nexfic
│   │   │   │   ├── migration.json
│   │   │   │   ├── migration.ts
│   │   │   │   └── ops.json
│   │   │   └── refs
│   │   │       └── db.json
│   │   └── snapshots
│   │       ├── 0eff9b188de35fade6c722d8e9c644f8e2669b2ff627edcd90a48b84c5bf0d2e
│   │       │   ├── contract.d.ts
│   │       │   └── contract.json
│   │       ├── 62f7e8a50d8fba403db183483fb3a56801cb04e75f75e0a6ba18561b5d3db2f0
│   │       │   ├── contract.d.ts
│   │       │   └── contract.json
│   │       ├── 670f1793971cc74e6ffe403fc400c5d345de927d14f89ed3f044517f013118d8
│   │       │   ├── contract.d.ts
│   │       │   └── contract.json
│   │       ├── aed16e6b0d341bfba68de5b74b93d50bff1746b48220e91d410d52393883222f
│   │       │   ├── contract.d.ts
│   │       │   └── contract.json
│   │       ├── e62a6e7921a64a2425ffc37f530ff2d5f05bdc52c2dd98a8a30ebc75f91bbec7
│   │       │   ├── contract.d.ts
│   │       │   └── contract.json
│   │       └── f23e02a9577e4bf7af706ea64798c0962a02baa660878ea6a9f610295aae41eb
│   │           ├── contract.d.ts
│   │           └── contract.json
│   ├── next.config.ts
│   ├── next-env.d.ts
│   ├── package.json
│   ├── package-lock.json
│   ├── prisma-8.md
│   ├── prisma.config.ts
│   ├── public
│   │   ├── file.svg
│   │   ├── globe.svg
│   │   ├── next.svg
│   │   ├── vercel.svg
│   │   └── window.svg
│   ├── README.md
│   ├── src
│   │   ├── app
│   │   │   ├── admin
│   │   │   │   ├── access-control
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── activities
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── audit-logs
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── devices
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── page.tsx
│   │   │   │   └── users
│   │   │   │       └── page.tsx
│   │   │   ├── alerts
│   │   │   │   └── page.tsx
│   │   │   ├── api
│   │   │   │   ├── admin
│   │   │   │   │   ├── activities
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── audit-logs
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── devices
│   │   │   │   │   │   ├── [deviceId]
│   │   │   │   │   │   │   ├── configuration
│   │   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── overview
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── permissions
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── users
│   │   │   │   │       ├── route.ts
│   │   │   │   │       └── [userId]
│   │   │   │   │           └── permissions
│   │   │   │   │               ├── grant
│   │   │   │   │               │   └── route.ts
│   │   │   │   │               ├── revoke
│   │   │   │   │               │   └── route.ts
│   │   │   │   │               └── route.ts
│   │   │   │   ├── auth
│   │   │   │   │   ├── login
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── logout
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   ├── me
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── register
│   │   │   │   │       └── route.ts
│   │   │   │   ├── devices
│   │   │   │   │   ├── [deviceId]
│   │   │   │   │   │   ├── dashboard
│   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   ├── history
│   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   ├── latest
│   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   └── rest-push-key
│   │   │   │   │   │       └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   ├── prisma-check
│   │   │   │   │   └── route.ts
│   │   │   │   ├── rest-pull
│   │   │   │   │   ├── devices
│   │   │   │   │   │   └── [deviceId]
│   │   │   │   │   │       └── test-connection
│   │   │   │   │   │           └── route.ts
│   │   │   │   │   └── test-endpoint
│   │   │   │   │       └── route.ts
│   │   │   │   └── rest-push
│   │   │   │       ├── devices
│   │   │   │       │   └── [deviceId]
│   │   │   │       │       └── route.ts
│   │   │   │       └── ingest
│   │   │   │           └── route.ts
│   │   │   ├── automation
│   │   │   │   └── page.tsx
│   │   │   ├── control
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard-monitor.tsx
│   │   │   ├── dashboard-sidebar.tsx
│   │   │   ├── devices
│   │   │   │   ├── [deviceId]
│   │   │   │   │   └── dashboard
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── new
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── page.tsx.backup-20261210-194848
│   │   │   │   └── page.tsx
│   │   │   ├── favicon.ico
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   ├── login
│   │   │   │   └── page.tsx
│   │   │   ├── monitoring
│   │   │   │   └── page.tsx
│   │   │   ├── page.tsx
│   │   │   └── register
│   │   │       └── page.tsx
│   │   ├── components
│   │   │   └── devices
│   │   │       ├── monitoring
│   │   │       │   ├── HistoryFilter.tsx
│   │   │       │   ├── MonitoringHeader.tsx
│   │   │       │   ├── MonitoringStatus.tsx
│   │   │       │   ├── ParameterCard.tsx
│   │   │       │   ├── ParameterChart.tsx
│   │   │       │   └── ParameterGrid.tsx
│   │   │       └── RestPushApiKey.tsx
│   │   ├── hooks
│   │   │   └── useDeviceMonitoring.ts
│   │   ├── lib
│   │   │   ├── auth.ts
│   │   │   ├── connection-secrets.ts
│   │   │   ├── monitoring
│   │   │   │   ├── formatters.ts
│   │   │   │   ├── queries.ts
│   │   │   │   └── types.ts
│   │   │   ├── permissions.ts
│   │   │   ├── rest-pull
│   │   │   │   └── api-discovery.ts
│   │   │   └── session.ts
│   │   └── prisma
│   │       ├── contract.d.ts
│   │       ├── contract.json
│   │       ├── contract.prisma
│   │       └── db.ts
│   ├── tsconfig.json
│   └── tsconfig.tsbuildinfo
└── worker
    ├── Dockerfile
    ├── src
    │   ├── adapters
    │   │   ├── modbus-rtu
    │   │   ├── modbus-tcp
    │   │   ├── mqtt
    │   │   ├── opc-ua
    │   │   ├── rest
    │   │   │   └── reader.ts
    │   │   └── websocket
    │   ├── core
    │   │   ├── adapter-registry.ts
    │   │   ├── device-loader.ts
    │   │   ├── engine.ts
    │   │   └── persistence.ts
    │   ├── index.ts
    │   └── interfaces
    │       ├── protocol-adapter.ts
    │       └── telemetry.ts
    └── tsconfig.json

108 directories, 142 files
```
