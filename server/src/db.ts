import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Staff, StaffCreate } from "@career-day/shared";

const dbPath = join(process.cwd(), "data", "career-day.db");
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const columns = db.prepare("PRAGMA table_info(staff)").all() as Array<{ name: string }>;
const hasEmailColumn = columns.some((column) => column.name === "email");

if (!hasEmailColumn) {
  db.exec("ALTER TABLE staff ADD COLUMN email TEXT NOT NULL DEFAULT '';");
}

db.exec(`
  UPDATE staff
  SET email = lower(
    replace(firstName, ' ', '') || '.' || replace(lastName, ' ', '') || '@school.edu'
  )
  WHERE email = '';
`);

const count = db.prepare("SELECT COUNT(*) as total FROM staff").get() as { total: number };

if (count.total === 0) {
  const seed = db.prepare(`
    INSERT INTO staff (firstName, lastName, email, role)
    VALUES (?, ?, ?, ?)
  `);

  [
    ["Avery", "Johnson", "avery.johnson@school.edu", "Teacher"],
    ["Morgan", "Patel", "morgan.patel@school.edu", "Principal"],
    ["Riley", "Garcia", "riley.garcia@school.edu", "Counselor"],
    ["Jordan", "Smith", "jordan.smith@school.edu", "Office Staff"]
  ].forEach(([firstName, lastName, email, role]) => seed.run(firstName, lastName, email, role));
}

export function listStaff(): Staff[] {
  return db.prepare("SELECT * FROM staff ORDER BY lastName ASC, firstName ASC").all() as Staff[];
}

export function createStaff(input: StaffCreate): Staff {
  const result = db
    .prepare("INSERT INTO staff (firstName, lastName, email, role) VALUES (?, ?, ?, ?)")
    .run(input.firstName, input.lastName, input.email, input.role);

  return getStaff(Number(result.lastInsertRowid));
}

export function updateStaff(id: number, input: StaffCreate): Staff | null {
  const result = db
    .prepare(
      `UPDATE staff
       SET firstName = ?, lastName = ?, email = ?, role = ?, updatedAt = CURRENT_TIMESTAMP
       WHERE id = ?`
    )
    .run(input.firstName, input.lastName, input.email, input.role, id);

  return result.changes === 0 ? null : getStaff(id);
}

export function deleteStaff(id: number): boolean {
  const result = db.prepare("DELETE FROM staff WHERE id = ?").run(id);
  return result.changes > 0;
}

export function getStaff(id: number): Staff {
  return db.prepare("SELECT * FROM staff WHERE id = ?").get(id) as Staff;
}

export function closeDatabase() {
  db.close();
}
