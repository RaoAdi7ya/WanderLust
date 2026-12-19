const router = require("express").Router();
const stays = require("../init/data").data.map((stay, index) => ({
  ...stay, _id: String(index + 1), reviews: [], owner: null
}));

router.get("/listings", (req, res) => {
  const category = String(req.query.category || "");
  const term = String(req.query.location || "").trim().toLowerCase();
  const allListings = stays.filter(stay =>
    (!category || stay.category === category) &&
    [stay.title, stay.country, stay.location].some(field => field.toLowerCase().includes(term))
  );
  res.render("listings/index.ejs", {allListings, activeCategory: category});
});
router.get("/listings/:id", (req, res) => {
  const listing = stays.find(item => item._id === req.params.id);
  if (!listing) return res.redirect("/listings");
  res.render("listings/show.ejs", {listing});
});
router.use((req, res) => res.status(503).send("Sample mode: only browsing is available."));
module.exports = router;
