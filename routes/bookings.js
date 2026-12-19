const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, validateBooking, isBookingOwnerOrHost } = require("../middleware");
const bookingController = require("../controllers/bookings");

// GET bookings - Render dashboard of user's bookings (Trips & Reservations)
router.get("/", isLoggedIn, wrapAsync(bookingController.index));

// POST booking - Create booking on a listing
router.post("/", isLoggedIn, validateBooking, wrapAsync(bookingController.createBooking));

// DELETE booking - Cancel booking
router.delete("/:bookingId", isLoggedIn, isBookingOwnerOrHost, wrapAsync(bookingController.cancelBooking));

module.exports = router;
