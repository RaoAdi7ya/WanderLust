const joi = require('joi');

const listingSchema = joi.object({
    listing: joi.object({
        title: joi.string().required(),
        price: joi.number().required().min(0),
        description: joi.string().required(),
        location: joi.string().required(),
        country: joi.string().required(),
        category: joi.string().valid("Trending", "Rooms", "Cities", "Mountains", "Beachfront", "Pools", "Nature", "Camping", "Unique Stays").optional()
    }).required()
}); 

module.exports.listingSchema = listingSchema;

module.exports.reviewSchema = joi.object({
    review: joi.object({
        rating: joi.number().required().min(1).max(5),
        comment: joi.string().required()
    }).required()
});

module.exports.bookingSchema = joi.object({
    booking: joi.object({
        checkIn: joi.date().required(),
        checkOut: joi.date().required().greater(joi.ref('checkIn')),
        guests: joi.number().integer().required().min(1).max(10),
    }).required()
});
