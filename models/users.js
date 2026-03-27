import pool from "../db/connection.js";

export async function findUserById(id) {
  const res = await pool.query(
    `SELECT id, username, email, created_at FROM users WHERE id=$1`,
    [id]
  );
  return res.rows[0] || null;
}

export async function findUserByLogin(login) {
  const res = await pool.query(
    `
    SELECT id, username, email, password_hash, created_at
    FROM users
    WHERE username=$1 OR email=$1
    `,
    [login]
  );
  return res.rows[0] || null;
}

export async function usernameTaken(username) {
  const res = await pool.query(`SELECT 1 FROM users WHERE username=$1`, [username]);
  return res.rows.length > 0;
}

export async function emailTaken(email) {
  const res = await pool.query(`SELECT 1 FROM users WHERE email=$1`, [email]);
  return res.rows.length > 0;
}

export async function createUser({ username, email, passwordHash }) {
  const res = await pool.query(
    `
    INSERT INTO users (username, email, password_hash)
    VALUES ($1,$2,$3)
    RETURNING id, username, email, created_at
    `,
    [username, email, passwordHash]
  );
  return res.rows[0];
}


export async function findUserAuthByLogin(login) {
    return findUserByLogin(login);
  }