require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/user');
const Listing = require('../models/listing');
const Review = require('../models/review');
const Booking = require('../models/booking');

const dbUrl = process.env.ATLASDB_URL || 'mongodb://localhost:27017/wanderlust';

// ─── Sample Users ────────────────────────────────────────────────────────────
const sampleUsers = [
  { username: 'alice_wander',   email: 'alice@wanderlust.com',   password: require("node:crypto").randomUUID() },
  { username: 'bob_explorer',   email: 'bob@wanderlust.com',     password: require("node:crypto").randomUUID() },
  { username: 'priya_travels',  email: 'priya@wanderlust.com',   password: require("node:crypto").randomUUID() },
  { username: 'carlos_viajes',  email: 'carlos@wanderlust.com',  password: require("node:crypto").randomUUID() },
  { username: 'yuki_journey',   email: 'yuki@wanderlust.com',    password: require("node:crypto").randomUUID() },
];

// ─── Review templates ────────────────────────────────────────────────────────
const reviewTemplates = [
  { rating: 5, comment: 'Absolutely stunning place! Every detail was perfect and the host was incredibly welcoming. Would book again in a heartbeat.' },
  { rating: 5, comment: 'One of the best stays of my life. The views were breathtaking and the amenities were top-notch. Highly recommended!' },
  { rating: 4, comment: 'Beautiful property in a great location. A few minor things could be improved, but overall a fantastic experience.' },
  { rating: 5, comment: 'Magical! Woke up every morning feeling like I was living in a dream. The local tips from the host were invaluable.' },
  { rating: 4, comment: 'Very comfortable and well-equipped. The neighbourhood was charming and easy to explore on foot.' },
  { rating: 5, comment: 'Worth every penny. The photos don\'t do it justice — it\'s even more beautiful in person.' },
  { rating: 3, comment: 'Nice place but a bit noisy at night. The location is great and the space itself is well designed.' },
  { rating: 5, comment: 'Perfect romantic getaway. The privacy and ambiance were exactly what we needed. Will definitely return.' },
  { rating: 4, comment: 'Great value for money. Clean, cozy, and the host responded super quickly to all our questions.' },
  { rating: 5, comment: 'Exceeded all expectations. The sunrise view from the terrace alone is worth the trip. Truly unforgettable.' },
  { rating: 4, comment: 'Lovely spot with great character. The check-in was seamless and the space felt like a home away from home.' },
  { rating: 5, comment: 'Spectacular in every way. We spent hours just sitting on the balcony soaking it all in. Pure bliss.' },
];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function futureDateRange(daysFromNow, nights) {
  const checkIn = new Date();
  checkIn.setDate(checkIn.getDate() + daysFromNow);
  const checkOut = new Date(checkIn);
  checkOut.setDate(checkOut.getDate() + nights);
  return { checkIn, checkOut };
}

async function seed() {
  await mongoose.connect(dbUrl);
  console.log('✅ Connected to MongoDB');

  // ── 1. Create users (skip if already exist) ──────────────────────────────
  const createdUsers = [];
  for (const u of sampleUsers) {
    let user = await User.findOne({ username: u.username });
    if (!user) {
      user = new User({ username: u.username, email: u.email });
      await User.register(user, u.password);
      console.log(`   👤 Created user: ${u.username}`);
    } else {
      console.log(`   👤 User already exists: ${u.username}`);
    }
    createdUsers.push(user);
  }

  // ── 2. Fetch all listings ─────────────────────────────────────────────────
  const listings = await Listing.find({});
  console.log(`\n📋 Found ${listings.length} listings — assigning owners, reviews & bookings...\n`);

  if (listings.length === 0) {
    console.log('❌ No listings found. Run `node init/index.js` first.');
    process.exit(1);
  }

  // ── 3. Assign real owners to listings (distributed across users) ──────────
  for (let i = 0; i < listings.length; i++) {
    const owner = createdUsers[i % createdUsers.length];
    await Listing.findByIdAndUpdate(listings[i]._id, { owner: owner._id });
    listings[i].owner = owner._id; // keep in-memory copy in sync
  }
  console.log(`   ✅ Assigned owners to all ${listings.length} listings`);

  let totalReviews = 0;
  let totalBookings = 0;

  for (const listing of listings) {
    // ── 3. Add 2-3 reviews per listing (skip if already has reviews) ────────
    if (listing.reviews.length === 0) {
      const reviewCount = randomBetween(2, 3);
      const addedReviewIds = [];

      for (let i = 0; i < reviewCount; i++) {
        const template = reviewTemplates[(totalReviews + i) % reviewTemplates.length];
        const author = createdUsers[(totalReviews + i) % createdUsers.length];

        const review = new Review({
          rating: template.rating,
          comment: template.comment,
          author: author._id,
        });
        await review.save();
        addedReviewIds.push(review._id);
        totalReviews++;
      }

      await Listing.findByIdAndUpdate(listing._id, {
        $push: { reviews: { $each: addedReviewIds } },
      });
    }

    // ── 4. Add 1-2 bookings per listing (skip if already has bookings) ──────
    const existingBookings = await Booking.countDocuments({ listing: listing._id });
    if (existingBookings === 0) {
      const bookingCount = randomBetween(1, 2);

      for (let i = 0; i < bookingCount; i++) {
        const guest = createdUsers[(totalBookings + i + 2) % createdUsers.length];
        const nights = randomBetween(2, 7);
        const daysOffset = randomBetween(5, 90);
        const { checkIn, checkOut } = futureDateRange(daysOffset + i * 10, nights);
        const guests = randomBetween(1, 4);
        const totalPrice = listing.price * nights;

        const booking = new Booking({
          listing: listing._id,
          guest: guest._id,
          checkIn,
          checkOut,
          guests,
          totalPrice,
          status: Math.random() > 0.15 ? 'Confirmed' : 'Cancelled',
        });
        await booking.save();
        totalBookings++;
      }
    }
  }

  console.log(`\n🎉 Seed complete!`);
  console.log(`   👥 Users    : ${createdUsers.length}`);
  console.log(`   ⭐ Reviews  : ${totalReviews}`);
  console.log(`   📅 Bookings : ${totalBookings}`);
  console.log(`\n🔐 Sample login credentials:`);


  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
