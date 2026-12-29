const Database = require("better-sqlite3");
const { caseFold } = require("unicode-case-folding");
const path = require("path");

// Open (or create) the database
const dbPath = path.join(__dirname, "game.db");
const db = new Database(dbPath);

// Database configuration
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        email TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        last_login TEXT
    );

    CREATE TABLE IF NOT EXISTS characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id INTEGER NOT NULL,
        name TEXT NOT NULL UNIQUE,

        map_id TEXT DEFAULT 'start',
        x INTEGER DEFAULT 0,
        y INTEGER DEFAULT 0,

        level INTEGER DEFAULT 1,
        hp INTEGER DEFAULT 100,
        mp INTEGER DEFAULT 50,

        FOREIGN KEY (account_id)
            REFERENCES accounts(id)
            ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_characters_account
    ON characters(account_id);

    CREATE UNIQUE INDEX IF NOT EXISTS idx_characters_name_nocase
    ON characters(LOWER(name));
`);
// Add Unicode-normalized character name keys
const characterColumns = db.pragma("table_info(characters)");

if (!characterColumns.some(column => column.name === "name_key")) {
    db.exec(`
        ALTER TABLE characters
        ADD COLUMN name_key TEXT;
    `);
}

// Backfill keys and enforce global case-insensitive uniqueness
const migrateCharacterNames = db.transaction(() => {
    const characters = db.prepare(
        "SELECT id, name FROM characters ORDER BY id"
    ).all();

    const seen = new Map();

    const updateNameKey = db.prepare(
        "UPDATE characters SET name_key = ? WHERE id = ?"
    );

    for (const character of characters) {
        const nameKey = caseFold(
            character.name.normalize("NFKC")
        ).normalize("NFKC");

        if (seen.has(nameKey)) {
            throw new Error(
                `Character name collision: "${character.name}" conflicts with "${seen.get(nameKey)}"`
            );
        }

        seen.set(nameKey, character.name);
        updateNameKey.run(nameKey, character.id);
    }

    db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_characters_name_key
        ON characters(name_key);
    `);
});

migrateCharacterNames();

// Ensure accounts table has a role column
const accountColumns = db.pragma("table_info(accounts)");

if (!accountColumns.some(column => column.name === "role")) {
    db.exec(`
        ALTER TABLE accounts
        ADD COLUMN role TEXT NOT NULL DEFAULT 'player'
        CHECK (role IN ('player', 'admin'));
    `);

    console.log("Added account role column.");
}
// Ensure accounts table has a suspended column
const updatedAccountColumns = db.pragma("table_info(accounts)");

if (!updatedAccountColumns.some(column => column.name === "suspended")) {
    db.exec(`
        ALTER TABLE accounts
        ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0
        CHECK (suspended IN (0, 1));
    `);

    console.log("Added account suspended column.");
}

console.log("Database initialized:", dbPath);

module.exports = db;
