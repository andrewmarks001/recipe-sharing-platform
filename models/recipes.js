import pool from "../db/connection.js";

export async function featuredRecipes() {
  const res = await pool.query(
    `
    SELECT
      r.id, r.title, r.description,
      r.user_id, u.username,
      COALESCE(AVG(ra.rating), 0)::float AS avg_rating,
      COUNT(ra.id)::int AS rating_count
    FROM recipes r
    JOIN users u ON u.id = r.user_id
    LEFT JOIN ratings ra ON ra.recipe_id = r.id
    GROUP BY r.id, u.id
    ORDER BY avg_rating DESC, rating_count DESC, r.created_at DESC
    LIMIT 6
    `
  );
  return res.rows;
}

export async function listRecipes(search = "") {
  const params = [];
  let where = "";

  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    where = `WHERE r.title ILIKE $1 OR r.ingredients ILIKE $1`;
  }

  const res = await pool.query(
    `
    SELECT
      r.id, r.title, r.description,
      r.prep_time, r.cook_time, r.servings,
      r.created_at, r.updated_at,
      r.user_id, u.username,
      COALESCE(AVG(ra.rating), 0)::float AS avg_rating,
      COUNT(ra.id)::int AS rating_count,
      (SELECT COUNT(*)::int FROM favorites f WHERE f.recipe_id = r.id) AS favorite_count
    FROM recipes r
    JOIN users u ON u.id = r.user_id
    LEFT JOIN ratings ra ON ra.recipe_id = r.id
    ${where}
    GROUP BY r.id, u.id
    ORDER BY r.created_at DESC
    `,
    params
  );

  return res.rows;
}

export async function getRecipeById(id) {
  const res = await pool.query(
    `
    SELECT
      r.*,
      u.username,
      COALESCE(AVG(ra.rating), 0)::float AS avg_rating,
      COUNT(ra.id)::int AS rating_count,
      (SELECT COUNT(*)::int FROM favorites f WHERE f.recipe_id = r.id) AS favorite_count
    FROM recipes r
    JOIN users u ON u.id = r.user_id
    LEFT JOIN ratings ra ON ra.recipe_id = r.id
    WHERE r.id = $1
    GROUP BY r.id, u.username
    `,
    [id]
  );
  return res.rows[0] || null;
}

export async function createRecipe({
  title,
  description,
  ingredients,
  instructions,
  prep_time,
  cook_time,
  servings,
  userId
}) {
  const res = await pool.query(
    `
    INSERT INTO recipes
      (title, description, ingredients, instructions, prep_time, cook_time, servings, user_id)
    VALUES
      ($1,$2,$3,$4,$5,$6,$7,$8)
    RETURNING id
    `,
    [
      title,
      description || null,
      ingredients,
      instructions,
      prep_time ? Number(prep_time) : null,
      cook_time ? Number(cook_time) : null,
      servings ? Number(servings) : null,
      userId
    ]
  );
  return res.rows[0];
}

export async function updateRecipe(id, userId, body) {
  const { title, description, ingredients, instructions, prep_time, cook_time, servings } = body;

  const res = await pool.query(
    `
    UPDATE recipes
    SET title=$1,
        description=$2,
        ingredients=$3,
        instructions=$4,
        prep_time=$5,
        cook_time=$6,
        servings=$7,
        updated_at=NOW()
    WHERE id=$8 AND user_id=$9
    RETURNING id
    `,
    [
      title,
      description || null,
      ingredients,
      instructions,
      prep_time ? Number(prep_time) : null,
      cook_time ? Number(cook_time) : null,
      servings ? Number(servings) : null,
      id,
      userId
    ]
  );

  return res.rows[0] || null;
}

export async function deleteRecipe(id, userId) {
  const res = await pool.query(
    `DELETE FROM recipes WHERE id=$1 AND user_id=$2 RETURNING id`,
    [id, userId]
  );
  return res.rows[0] || null;
}

export async function listRecipesByUser(userId) {
  const res = await pool.query(
    `
    SELECT id, title, created_at, updated_at
    FROM recipes
    WHERE user_id=$1
    ORDER BY created_at DESC
    `,
    [userId]
  );
  return res.rows;
}