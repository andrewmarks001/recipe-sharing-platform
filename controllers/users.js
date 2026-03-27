import express from "express";
import bcrypt from "bcrypt";
import { createSession, destroySession } from "../middleware/auth.js";
import { createUser, emailTaken, findUserAuthByLogin, findUserById, usernameTaken } from "../models/users.js";
import { listRecipesByUser } from "../models/recipes.js";

const router = express.Router();

// GET /register
router.get("/register", (req, res) => {
  res.render("users/register", { title: "Register" });
});

// POST /register
router.post("/register", async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).render("users/register", {
        title: "Register",
        error: "All fields are required.",
        form: { username, email }
      });
    }

    if (await usernameTaken(username)) {
      return res.status(400).render("users/register", {
        title: "Register",
        error: "Username already taken.",
        form: { username, email }
      });
    }

    if (await emailTaken(email)) {
      return res.status(400).render("users/register", {
        title: "Register",
        error: "Email already taken.",
        form: { username, email }
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser({ username, email, passwordHash });

    await createSession(res, user.id);
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

// GET /login
router.get("/login", (req, res) => {
  res.render("users/login", {
    title: "Login",
    next: req.query.next || "/"
  });
});

// POST /login
router.post("/login", async (req, res, next) => {
  try {
    const { login, password, next: nextUrl } = req.body;

    if (!login || !password) {
      return res.status(400).render("users/login", {
        title: "Login",
        error: "Login and password are required.",
        next: nextUrl || "/"
      });
    }

    const user = await findUserAuthByLogin(login);
    if (!user) {
      return res.status(400).render("users/login", {
        title: "Login",
        error: "Invalid credentials.",
        next: nextUrl || "/"
      });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(400).render("users/login", {
        title: "Login",
        error: "Invalid credentials.",
        next: nextUrl || "/"
      });
    }

    await createSession(res, user.id);
    res.redirect(nextUrl || "/");
  } catch (err) {
    next(err);
  }
});

// POST /logout
router.post("/logout", async (req, res, next) => {
  try {
    await destroySession(req, res);
    res.redirect("/");
  } catch (err) {
    next(err);
  }
});

// GET /users/:id
router.get("/users/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await findUserById(id);
    if (!user) return res.status(404).render("not-found", { title: "Not Found" });

    const recipes = await listRecipesByUser(id);

    res.render("users/show", {
      title: `${user.username}`,
      profile: user,
      recipes
    });
  } catch (err) {
    next(err);
  }
});

export default router;