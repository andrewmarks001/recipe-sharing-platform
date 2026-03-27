import crypto from "crypto";
import pool from "../db/connection.js";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "session_id";

function cookieOptions() {
  const secure = String(process.env.SESSION_COOKIE_SECURE || "false") === "true";
  return { httpOnly: true, sameSite: "lax", secure };
}

function newSessionId() {
  return crypto.randomBytes(32).toString("hex");
}

export async function authMiddleware(req, res, next) {
  try {
    req.user = null;

    const sid = req.cookies[COOKIE_NAME];
    if (sid) {
      const result = await pool.query(
        `
        SELECT u.id, u.username, u.email, u.created_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.session_id = $1
        `,
        [sid]
      );

      if (result.rows.length === 1) {
        req.user = result.rows[0];
      }
    }

    res.locals.user = req.user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    const nextUrl = encodeURIComponent(req.originalUrl || "/");
    return res.redirect(`/login?next=${nextUrl}`);
  }
  next();
}

export async function createSession(res, userId) {
  const sid = newSessionId();

  await pool.query(
    `INSERT INTO sessions (session_id, user_id) VALUES ($1, $2)`,
    [sid, userId]
  );

  res.cookie(COOKIE_NAME, sid, cookieOptions());
}

export async function destroySession(req, res) {
  const sid = req.cookies[COOKIE_NAME];

  if (sid) {
    await pool.query(`DELETE FROM sessions WHERE session_id = $1`, [sid]);
  }

  res.clearCookie(COOKIE_NAME, cookieOptions());
}