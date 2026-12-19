# FWSTCL ONE | Growth Workbench
Release: 3.0 hosted QAS

## Architecture
Browser workspaces in public/assets; Worker transaction handlers in src; D1 schema migrations in drizzle. Source has no embedded credentials. The first authenticated visitor on the owner-private site initializes the owner role; superadmin assigns employee email roles and can deactivate access. Employee Site access must also be granted separately. Do not change audience before owner initialization.

## Running checks
Node 22+: npm test; npm run build. Publish Worker and D1 migrations using the hosting service. This edition is not a PHP/MySQL server; the separate Hostinger edition contains that runtime.

## Operational boundaries
Single URL diagnostics target an explicit FWSTCL host allowlist. Limited crawler requires robots review. CRM, content template, campaign, task and market evidence registers store real records. Local creative tools process files in browser. Licensed company datasets, global ranking/backlink indexes, paid content and video providers, unattended scheduling and social publishing require separate implementation/configuration. No fake data, no automatic outreach. Do not treat research as confirmed business demand.
