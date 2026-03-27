import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { createRecipe, deleteRecipe, getRecipeById, listRecipes, updateRecipe } from "../models/recipes.js";
import { getUserRatingForRecipe, upsertRating } from "../models/ratings.js";
import { isFavorited, toggleFavorite } from "../models/favorites.js";

const router = express.Router();

// GET /recipes
router.get("/", async (req, res, next) => {
  try {
    const search = req.query.search || "";
    const recipes = await listRecipes(search);

    res.render("recipes/index", {
      title: "Recipes",
      recipes,
      search
    });
  } catch (err) {
    next(err);
  }
});

// GET /recipes/new
router.get("/new", requireAuth, (req, res) => {
  res.render("recipes/new", { title: "New Recipe" });
});

// POST /recipes
router.post("/", requireAuth, async (req, res, next) => {
  try {
    const { title, ingredients, instructions } = req.body;

    if (!title || !ingredients || !instructions) {
      return res.status(400).render("recipes/new", {
        title: "New Recipe",
        error: "Title, ingredients, and instructions are required.",
        form: req.body
      });
    }

    const created = await createRecipe({
      ...req.body,
      userId: req.user.id
    });

    res.redirect(`/recipes/${created.id}`);
  } catch (err) {
    next(err);
  }
});

// GET /recipes/:id
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const recipe = await getRecipeById(id);
    if (!recipe) return res.status(404).render("not-found", { title: "Not Found" });

    const isOwner = req.user && req.user.id === recipe.user_id;

    let myRating = null;
    let favorited = false;
    if (req.user) {
      myRating = await getUserRatingForRecipe(id, req.user.id);
      favorited = await isFavorited({ recipeId: id, userId: req.user.id });
    }

    res.render("recipes/show", {
      title: recipe.title,
      recipe,
      isOwner,
      myRating,
      favorited
    });
  } catch (err) {
    next(err);
  }
});

// GET /recipes/:id/edit
router.get("/:id/edit", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const recipe = await getRecipeById(id);
    if (!recipe) return res.status(404).render("not-found", { title: "Not Found" });

    if (recipe.user_id !== req.user.id) {
      return res.status(403).render("unauthorized", {
        title: "Unauthorized",
        message: "You cannot edit someone else's recipe."
      });
    }

    res.render("recipes/edit", { title: "Edit Recipe", recipe });
  } catch (err) {
    next(err);
  }
});

// POST /recipes/:id (update)
router.post("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const { title, ingredients, instructions } = req.body;
    if (!title || !ingredients || !instructions) {
      const recipe = await getRecipeById(id);
      return res.status(400).render("recipes/edit", {
        title: "Edit Recipe",
        error: "Title, ingredients, and instructions are required.",
        recipe: { ...(recipe || {}), ...req.body, id }
      });
    }

    const updated = await updateRecipe(id, req.user.id, req.body);
    if (!updated) {
      return res.status(403).render("unauthorized", {
        title: "Unauthorized",
        message: "You cannot update someone else's recipe."
      });
    }

    res.redirect(`/recipes/${id}`);
  } catch (err) {
    next(err);
  }
});

// POST /recipes/:id/delete
router.post("/:id/delete", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const deleted = await deleteRecipe(id, req.user.id);

    if (!deleted) {
      return res.status(403).render("unauthorized", {
        title: "Unauthorized",
        message: "You cannot delete someone else's recipe."
      });
    }

    res.redirect("/my-recipes");
  } catch (err) {
    next(err);
  }
});

// POST /recipes/:id/rate
router.post("/:id/rate", requireAuth, async (req, res, next) => {
  try {
    const recipeId = Number(req.params.id);
    const rating = Number(req.body.rating);

    if (![1, 2, 3, 4, 5].includes(rating)) {
      return res.redirect(`/recipes/${recipeId}`);
    }

    await upsertRating({ recipeId, userId: req.user.id, rating });
    res.redirect(`/recipes/${recipeId}`);
  } catch (err) {
    next(err);
  }
});

// POST /recipes/:id/favorite
router.post("/:id/favorite", requireAuth, async (req, res, next) => {
  try {
    const recipeId = Number(req.params.id);
    await toggleFavorite({ recipeId, userId: req.user.id });
    res.redirect(`/recipes/${recipeId}`);
  } catch (err) {
    next(err);
  }
});

export default router;