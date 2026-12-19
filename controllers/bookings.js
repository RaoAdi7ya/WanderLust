const Booking = require("../models/booking");
const Listing = require("../models/listing");

// List all bookings for current user (trips and reservations)
module.exports.index = async (req, res) => {
  const myTrips = await Booking.find({ guest: req.user._id })
    .populate("listing")
    .sort({ checkIn: 1 });

  // Find all listings owned by current user to show reservations on them
  const myListings = await Listing.find({ owner: req.user._id });
  const myListingIds = myListings.map((l) => l._id);
  const myReservations = await Booking.find({ listing: { $in: myListingIds } })
    .populate("listing")
    .populate("guest")
    .sort({ checkIn: 1 });

  res.render("bookings/index.ejs", { myTrips, myReservations });
};

// Create a booking
module.exports.createBooking = async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  
  if (!listing) {
    req.flash("error", "Listing not found!");
    return res.redirect("/listings");
  }

  // Prevent hosts from booking their own listing
  if (listing.owner?.equals(req.user._id)) {
    req.flash("error", "You cannot book your own property!");
    return res.redirect(`/listings/${id}`);
  }

  const checkInDate = new Date(req.body.booking.checkIn);
  const checkOutDate = new Date(req.body.booking.checkOut);
  
  // Validation
  if (checkOutDate <= checkInDate) {
    req.flash("error", "Check-out date must be after check-in date!");
    return res.redirect(`/listings/${id}`);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (checkInDate < today) {
    req.flash("error", "You cannot book a date in the past!");
    return res.redirect(`/listings/${id}`);
  }

  // Overlap checking
  const conflictingBooking = await Booking.findOne({
    listing: id,
    status: "Confirmed",
    $or: [
      { checkIn: { $lt: checkOutDate }, checkOut: { $gt: checkInDate } },
    ],
  });

  if (conflictingBooking) {
    req.flash(
      "error",
      "These dates are already booked! Please select another date range."
    );
    return res.redirect(`/listings/${id}`);
  }

  // Calculate price
  const diffTime = Math.abs(checkOutDate - checkInDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const totalPrice = diffDays * listing.price;

  const newBooking = new Booking({
    listing: id,
    guest: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    guests: req.body.booking.guests,
    totalPrice: totalPrice,
    status: "Confirmed",
  });

  await newBooking.save();
  req.flash("success", "Successfully booked your stay!");
  res.redirect("/bookings");
};

// Cancel a booking
module.exports.cancelBooking = async (req, res) => {
  const { bookingId } = req.params;
  await Booking.findByIdAndDelete(bookingId);
  req.flash("success", "Successfully cancelled your booking!");
  res.redirect("/bookings");
};
