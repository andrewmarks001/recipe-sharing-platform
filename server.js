import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { engine } from "express-handlebars";
import path from "path";
import { fileURLToPath } from "url";

import { authMiddleware } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { featuredRecipes } from "./models/recipes.js";

import usersRouter from "./controllers/users.js";
import recipesRouter from "./controllers/recipes.js";
import favoritesRouter from "./controllers/favorites.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function formatDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

const app = express();

app.engine(
  "hbs",
  engine({
    extname: ".hbs",
    defaultLayout: "main",
    helpers: {
      eq(a, b) {
        return a === b;
      },
      formatDate
    }
  })
);
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));
app.use(authMiddleware);

app.get("/", async (req, res, next) => {
  try {
    const recipes = await featuredRecipes();
    res.render("home", {
      title: "Home",
      recipes
    });
  } catch (err) {
    next(err);
  }
});

app.use("/", usersRouter);
app.use("/recipes", recipesRouter);
app.use("/", favoritesRouter);

app.use((req, res) => {
  res.status(404).render("not-found", { title: "Not Found" });
});

app.use(errorHandler);

app.listen(process.env.PORT || 3000, () => {
  console.log(`http://localhost:${process.env.PORT || 3000}`);
});
