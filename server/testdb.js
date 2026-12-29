const db = require("./database");

// List tables
const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type = 'table'
`).all();

console.log("Tables:", tables);

// Check accounts structure
const columns = db.prepare(`
    PRAGMA table_info(accounts)
`).all();

console.log("Account columns:", columns);

// Close database after testing
db.close();
