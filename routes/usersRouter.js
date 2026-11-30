const express = require("express");
const router = express.Router();
const isLoggedin = require("../middleware/isLoggedIn");
const Product = require("../models/product-model");
const razorpay = require("../config/razorpay");

const User = require("../models/user-model");

const {
    registerUser,
    loginUser,
    logout,
} = require("../controllers/authController");


router.get("/", function (req, res) {
    res.send("hey its working");
});

router.post("/register", registerUser);

router.post("/login", loginUser);

router.get("/logout", logout);


// ADD / REMOVE PRODUCT FROM WISHLIST
router.post("/wishlist/:productId", isLoggedin, async function (req, res) {
    try {
        const user = await User.findOne({ email: req.user.email });

        const productId = req.params.productId;

        if (user.wishlist.includes(productId)) {
            user.wishlist.pull(productId);
        } else {
            user.wishlist.push(productId);
        }

        await user.save();

        res.redirect("/shop");

    } catch (err) {
        console.log(err);
        res.redirect("/shop");
    }
});


// DISPLAY WISHLIST
router.get("/wishlist", isLoggedin, async function (req, res) {
    try {
        const user = await User.findOne({ email: req.user.email })
            .populate("wishlist");

        res.render("wishlist", {
            products: user.wishlist
        });

    } catch (err) {
        console.log(err);
        res.redirect("/shop");
    }
});


router.post("/create-payment", isLoggedin, async function (req, res) {
    try {

        const user = await User.findOne({
            email: req.user.email
        }).populate("cart.product");

        if (!user || user.cart.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty"
            });
        }

        let total = 0;

        for (let item of user.cart) {

            if (!item.product) {
                return res.status(400).json({
                    message: "Product not found"
                });
            }

            const price = item.product.price - item.product.discount;

            if (!Number.isFinite(price) || price < 0) {
                return res.status(400).json({
                    message: "Invalid product price"
                });
            }

            total += price * item.quantity;
        }

        const options = {
            amount: Math.round(total * 100),
            currency: "INR",
            receipt: "receipt_" + Date.now()
        };

        const order = await razorpay.orders.create(options);

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            key: process.env.RAZORPAY_KEY_ID
        });

    } catch (err) {
        console.log(err);

        res.status(500).json({
            message: "Payment order creation failed"
        });
    }
});



module.exports = router;
