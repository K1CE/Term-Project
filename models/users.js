const bcrypt = require('bcryptjs');
const db = require('../db/database');

// CREATE: add a new user, return the new user's ID
function createUser(firstName, lastName, email, password) {
  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(`INSERT INTO users (first_name, last_name, email, password_hash)
              VALUES (?, ?, ?, ?)`)
    .run(firstName, lastName, email, passwordHash);
  return result.lastInsertRowid;
}

// LOGIN: return the user if the email and password match, otherwise null
function authenticate(email, password) {
  const user = db
    .prepare('SELECT user_id, first_name, password_hash FROM users WHERE email = ?')
    .get(email);
  if (!user) return null;                                             // no such email
  if (!bcrypt.compareSync(password, user.password_hash)) return null; // wrong password
  return { userId: user.user_id, firstName: user.first_name };
}
function findUserById(userId) {
  return db.prepare(`
    SELECT user_id AS userId,
           first_name AS firstName,
           last_name AS lastName,
           email,
           created_at AS createdAt
    FROM users
    WHERE user_id = ?
  `).get(userId);
}

module.exports = { createUser, authenticate, findUserById };
