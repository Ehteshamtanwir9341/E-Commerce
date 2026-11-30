
const mongoose = require("mongoose");

const userSchema = mongoose.Schema({

    fullname: {
        type: String,
        minLength: 3,
        trim: true,
    },

    email: String,

    password: String,

    // CART
    cart: [
        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "product",
            },

            quantity: {
                type: Number,
                default: 1,
                min: 1
            }
        }
    ],

    // WISHLIST (NEW)
    wishlist: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "product"
        }
    ],

    // ORDERS
    orders: {
        type: Array,
        default: [],
    },

    contact: Number,

    picture: String,

});

module.exports = mongoose.model("user", userSchema);
