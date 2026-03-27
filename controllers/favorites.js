import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { listFavorites } from "../models/favorites.js";
import { listRecipesByUser } from "../models/recipes.js";

const router = express.Router();

// GET /favorites
router.get("/favorites", requireAuth, async (req, res, next) => {
  try {
    const recipes = await listFavorites(req.user.id);
    res.render("favorites", { title: "Favorites", recipes });
  } catch (err) {
    next(err);
  }
});

// GET /my-recipes
router.get("/my-recipes", requireAuth, async (req, res, next) => {
  try {
    const recipes = await listRecipesByUser(req.user.id);
    res.render("my-recipes", { title: "My Recipes", recipes });
  } catch (err) {
    next(err);
  }
});

export default router;