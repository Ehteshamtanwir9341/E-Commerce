
const mongoose = require("mongoose");

const productSchema = mongoose.Schema({

    image: Buffer,

    name: String,

    price: Number,

    discount: {
        type: Number,
        default: 0,
    },

    stock: {
        type: Number,
        default: 0
    },

    // NEW: PRODUCT CATEGORY
    category: {
        type: String,
        default: "Other"
    },

    // NEW: PRODUCT RATING
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },

    // NEW: TOTAL REVIEWS
    numReviews: {
        type: Number,
        default: 0
    },

    bgcolor: String,

    panelcolor: String,

    textcolor: String

});

module.exports = mongoose.model("product", productSchema);
