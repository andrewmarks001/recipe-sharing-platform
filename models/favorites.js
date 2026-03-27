import pool from "../db/connection.js";

export async function isFavorited({ recipeId, userId }) {
  const res = await pool.query(
    `SELECT 1 FROM favorites WHERE recipe_id=$1 AND user_id=$2`,
    [recipeId, userId]
  );
  return res.rows.length > 0;
}

export async function toggleFavorite({ recipeId, userId }) {
  const exists = await isFavorited({ recipeId, userId });

  if (exists) {
    await pool.query(
      `DELETE FROM favorites WHERE recipe_id=$1 AND user_id=$2`,
      [recipeId, userId]
    );
    return false;
  }

  await pool.query(
    `INSERT INTO favorites (recipe_id, user_id) VALUES ($1,$2)`,
    [recipeId, userId]
  );
  return true;
}

export async function listFavorites(userId) {
  const res = await pool.query(
    `
    SELECT
      r.id, r.title, r.description,
      u.id AS user_id, u.username,
      (SELECT COUNT(*)::int FROM favorites f2 WHERE f2.recipe_id = r.id) AS favorite_count
    FROM favorites f
    JOIN recipes r ON r.id = f.recipe_id
    JOIN users u ON u.id = r.user_id
    WHERE f.user_id = $1
    ORDER BY f.created_at DESC
    `,
    [userId]
  );
  return res.rows;
}