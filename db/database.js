const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Open (or create) the database file: db/app.db
const db = new Database(path.join(__dirname, 'app.db'));

// SQLite ignores foreign keys unless you turn them on (every connection!)
db.pragma('foreign_keys = ON');

// Create the tables if they don't exist yet
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = db;
