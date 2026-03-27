export function errorHandler(err, req, res, next) {
  console.error(err);

  if (err?.code === "23505") {
    return res.status(400).render("unauthorized", {
      title: "Error",
      message: "That value is already taken."
    });
  }

  if (err?.code === "23503") {
    return res.status(400).render("unauthorized", {
      title: "Invalid Request",
      message: "That resource could not be found or is no longer available."
    });
  }

  res.status(500).render("unauthorized", {
    title: "Server Error",
    message: "Something went wrong."
  });
}
