if(process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

if (process.env.RENDER === "true") {
  require("dotenv").config({ path: "/etc/secrets/wandy.env", quiet: true });
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError");
const session = require("express-session");
const MongoStore = require("connect-mongo").default || require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user");

const listings = require("./routes/listings");
const reviews = require("./routes/review");
const users = require("./routes/user");
const bookings = require("./routes/bookings");

const demo = !process.env.ATLASDB_URL && process.env.NODE_ENV === "production";
const dbUrl = process.env.ATLASDB_URL || "mongodb://127.0.0.1:27017/wanderlust";
app.locals.demo = demo;
app.locals.success = [];
app.locals.error = [];
app.locals.currentUser = null;
app.locals.mapTilerKey = "";
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "public")));


app.get("/", (req, res) => res.redirect("/listings"));
if (demo) {
  app.use(require("./routes/demo"));
} else {
const connection = mongoose.connect(dbUrl, {maxPoolSize: 5, serverSelectionTimeoutMS: 8000});
connection.catch(() => console.error("Database connection failed"));
app.use(async (req, res, next) => {
  try { await connection; next(); }
  catch { res.status(503).send("Database unavailable. Please try later."); }
});
const store = MongoStore.create({
  mongoUrl: dbUrl,
  crypto: {
    secret: process.env.SECRET,
  },
  touchAfter: 24 * 60 * 60, // time period in seconds
});

store.on("error", (err) => {
  console.error("Session store error");
});

const sessionConfig = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    httpOnly: true,
  },
};



app.use(session(sessionConfig));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currentUser = req.user;
  res.locals.mapTilerKey = process.env.MAPTILER_KEY; 
  next();
});






const aiRoutes = require("./routes/ai");

app.use("/listings", listings);
app.use("/listings/:id/reviews", reviews);
app.use("/listings/:id/bookings", bookings);
app.use("/bookings", bookings);
app.use("/api/ai", aiRoutes);
app.use("/", users);
}

app.use((req, res, next) => {
  next(new ExpressError("Page Not Found", 404));
});

app.use((err, req, res, next) => {
  let { statusCode = 500, message = "Something went wrong!" } = err;
  if (statusCode >= 500) message = "This request could not be completed.";
  res.status(statusCode).render("error.ejs", { err: {statusCode, message} });
});

if (require.main === module) app.listen(process.env.PORT || 8080);
module.exports = app;
