require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const initData = require('./data');
const Listing = require('../models/listing.js');

const dbUrl = process.env.ATLASDB_URL || 'mongodb://localhost:27017/wanderlust';

main().then(() => {
    console.log('Database connection established');
}).catch(err => {
    console.error('Database connection error:', err);
});

async function main() {
    await mongoose.connect(dbUrl);
}

const initDB = async () => {
    // Get titles of listings already in the DB so we don't duplicate them
    const existing = await Listing.find({}, 'title').lean();
    const existingTitles = new Set(existing.map((l) => l.title));

    const toInsert = initData.data
        .filter((obj) => !existingTitles.has(obj.title))
        .map((obj) => ({ ...obj, owner: '69f37708437d3b2e328016a0' }));

    if (toInsert.length === 0) {
        console.log('No new listings to add — database is already up to date.');
    } else {
        await Listing.insertMany(toInsert);
        console.log(`Added ${toInsert.length} new listings. Total in DB: ${existing.length + toInsert.length}`);
    }
    process.exit(0);
};

initDB();
