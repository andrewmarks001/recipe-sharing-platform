import pool from "../db/connection.js";

export async function upsertRating({ recipeId, userId, rating }) {
  await pool.query(
    `
    INSERT INTO ratings (recipe_id, user_id, rating)
    VALUES ($1, $2, $3)
    ON CONFLICT (recipe_id, user_id)
    DO UPDATE SET rating = EXCLUDED.rating
    `,
    [recipeId, userId, rating]
  );
}

export async function getUserRatingForRecipe(recipeId, userId) {
  const res = await pool.query(
    `SELECT rating FROM ratings WHERE recipe_id=$1 AND user_id=$2`,
    [recipeId, userId]
  );
  return res.rows[0]?.rating ?? null;
}