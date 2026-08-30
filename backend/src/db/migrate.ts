import crypto from "crypto";
import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

type Direction = "up" | "down";

interface MigrationFile {
  id: string;
  name: string;
  direction: Direction;
  path: string;
  sql: string;
  checksum: string;
}

const MIGRATION_PATTERN = /^(\d+)_(.+)\.(up|down)\.sql$/;

function checksum(sql: string): string {
  return crypto.createHash("sha256").update(sql).digest("hex");
}

function readMigrations(migrationsDir: string): MigrationFile[] {
  return fs
    .readdirSync(migrationsDir)
    .map((file) => {
      const match = file.match(MIGRATION_PATTERN);
      if (!match) return null;
      const sqlPath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(sqlPath, "utf8");
      return {
        id: match[1],
        name: match[2],
        direction: match[3] as Direction,
        path: sqlPath,
        sql,
        checksum: checksum(sql),
      };
    })
    .filter((migration): migration is MigrationFile => migration !== null);
}

function ensureMigrationTable(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

function appliedIds(db: Database.Database): Set<string> {
  ensureMigrationTable(db);
  const rows = db.prepare("SELECT id FROM schema_migrations ORDER BY id").all() as Array<{ id: string }>;
  return new Set(rows.map((row) => row.id));
}

function migrateUp(db: Database.Database, migrations: MigrationFile[]): void {
  const applied = appliedIds(db);
  const upMigrations = migrations
    .filter((migration) => migration.direction === "up")
    .sort((a, b) => a.id.localeCompare(b.id));

  const run = db.transaction(() => {
    for (const migration of upMigrations) {
      if (applied.has(migration.id)) continue;
      db.exec(migration.sql);
      db.prepare("INSERT INTO schema_migrations (id, name, checksum) VALUES (?, ?, ?)").run(
        migration.id,
        migration.name,
        migration.checksum,
      );
      console.log(`applied ${migration.id}_${migration.name}`);
    }
  });
  run();
}

function migrateDown(db: Database.Database, migrations: MigrationFile[], steps: number): void {
  ensureMigrationTable(db);
  const applied = db
    .prepare("SELECT id, name FROM schema_migrations ORDER BY id DESC LIMIT ?")
    .all(steps) as Array<{ id: string; name: string }>;
  const downById = new Map(
    migrations.filter((migration) => migration.direction === "down").map((migration) => [migration.id, migration]),
  );

  const run = db.transaction(() => {
    for (const row of applied) {
      const migration = downById.get(row.id);
      if (!migration) {
        throw new Error(`missing rollback migration for ${row.id}_${row.name}`);
      }
      db.exec(migration.sql);
      db.prepare("DELETE FROM schema_migrations WHERE id = ?").run(row.id);
      console.log(`rolled back ${row.id}_${row.name}`);
    }
  });
  run();
}

function printStatus(db: Database.Database, migrations: MigrationFile[]): void {
  const applied = appliedIds(db);
  for (const migration of migrations.filter((item) => item.direction === "up").sort((a, b) => a.id.localeCompare(b.id))) {
    console.log(`${applied.has(migration.id) ? "up" : "pending"} ${migration.id}_${migration.name}`);
  }
}

function seed(db: Database.Database, seedsDir: string): void {
  if (!fs.existsSync(seedsDir)) return;
  const files = fs.readdirSync(seedsDir).filter((file) => file.endsWith(".sql")).sort();
  const run = db.transaction(() => {
    for (const file of files) {
      db.exec(fs.readFileSync(path.join(seedsDir, file), "utf8"));
      console.log(`seeded ${file}`);
    }
  });
  run();
}

const command = process.argv[2] ?? "status";
const dbPath = process.env.AINET_DB_PATH ?? path.join(process.cwd(), "payments.db");
const migrationsDir = process.env.AINET_MIGRATIONS_DIR ?? path.join(__dirname, "migrations");
const seedsDir = process.env.AINET_SEEDS_DIR ?? path.join(__dirname, "seeds");
const db = new Database(dbPath);

try {
  const migrations = readMigrations(migrationsDir);
  if (command === "up") migrateUp(db, migrations);
  else if (command === "down") migrateDown(db, migrations, Number(process.argv[3] ?? 1));
  else if (command === "seed") seed(db, seedsDir);
  else if (command === "status") printStatus(db, migrations);
  else throw new Error(`unknown migration command: ${command}`);
} finally {
  db.close();
}
