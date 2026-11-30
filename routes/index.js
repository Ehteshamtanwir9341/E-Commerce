const crypto = require("crypto");
const razorpay = require("../config/razorpay");
const express = require("express");
const router = express.Router();

const isLoggedin = require("../middleware/isLoggedIn");
const productModel = require("../models/product-model");
const userModel = require("../models/user-model");


// HOME PAGE
router.get("/", function (req, res) {

    let error = req.flash("error");

    res.render("index", {
        error,
        loggedin: false
    });

});


// SHOP PAGE

// SHOP PAGE
router.get("/shop", isLoggedin, async function (req, res) {

    try {

        let {
            sortby,
            collection,
            discount,
            availability,
            search,
            category,
            minPrice,
            maxPrice
        } = req.query;

        sortby = sortby || "popular";

        let filter = {};

        // NEW COLLECTION
        if (collection === "new") {
            sortby = "newest";
        }

        // DISCOUNT FILTER
        if (discount === "true") {
            filter.discount = { $gt: 0 };
        }

        // AVAILABILITY FILTER
        if (availability === "in-stock") {
            filter.stock = { $gt: 0 };
        }

        // SEARCH FILTER
        if (search && search.trim() !== "") {
            filter.name = {
                $regex: search.trim(),
                $options: "i"
            };
        }

        // CATEGORY FILTER
        if (category) {
            filter.category = category;
        }

        // PRICE FILTER
        let priceFilter = {};

        if (minPrice !== undefined && minPrice !== "") {
            let min = Number(minPrice);

            if (Number.isFinite(min) && min >= 0) {
                priceFilter.$gte = min;
            }
        }

        if (maxPrice !== undefined && maxPrice !== "") {
            let max = Number(maxPrice);

            if (Number.isFinite(max) && max >= 0) {
                priceFilter.$lte = max;
            }
        }

        if (Object.keys(priceFilter).length > 0) {
            filter.price = priceFilter;
        }

        // FETCH PRODUCTS
        let query = productModel.find(filter);

        if (sortby === "newest") {
            query = query.sort({ _id: -1 });
        }

        let products = await query;

        // GET LOGGED-IN USER
        let user = await userModel.findOne({
            email: req.user.email
        });

        if (!user) {
            return res.redirect("/");
        }

        // WISHLIST PRODUCT IDS
        let wishlistIds = (user.wishlist || []).map(id =>
            id.toString()
        );

        let success = req.flash("success");

        res.render("shop", {

            products,
            success,
            sortby,

            collection,
            discount,
            availability,

            search: search || "",
            category: category || "",
            minPrice: minPrice || "",
            maxPrice: maxPrice || "",

            wishlistIds

        });

    } catch (err) {

        console.log(err);
        res.status(500).send("Something went wrong");

    }

});


// MY ACCOUNT PAGE
router.get("/myaccount", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    });

    if (!user) {
        return res.redirect("/");
    }

    res.render("myaccount", {
        user
    });

});


// ADD / REMOVE FROM WISHLIST
router.post("/wishlist/:id", isLoggedin, async (req, res) => {

    try {

        let user = await userModel.findOne({
            email: req.user.email
        });

        if (!user) {
            return res.redirect("/");
        }

        let product = await productModel.findById(req.params.id);

        if (!product) {
            req.flash("error", "Product not found");
            return res.redirect("/shop");
        }

        let productId = product._id.toString();

        // CHECK IF PRODUCT ALREADY EXISTS
        let exists = user.wishlist.some(id =>
            id.toString() === productId
        );

        if (exists) {

            // REMOVE FROM WISHLIST
            user.wishlist.pull(product._id);

        } else {

            // ADD TO WISHLIST
            user.wishlist.push(product._id);

        }

        await user.save();

        if (req.get("referer") && req.get("referer").includes("/users/wishlist")) {
        res.redirect("/users/wishlist");
        } else {
        res.redirect("/shop");
}

    } catch (err) {

        console.log(err);
        res.status(500).send("Wishlist error");

    }

});



// CART PAGE
router.get("/cart", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    }).populate("cart.product");

    if (!user) {
        return res.redirect("/");
    }

    // Remove cart items whose products no longer exist
    user.cart = user.cart.filter((item) => item.product);

    await user.save();

    // Calculate total bill
    let bill = 0;

    user.cart.forEach((item) => {

        let price = Number(item.product.price);
        let discount = Number(item.product.discount || 0);
        let quantity = Number(item.quantity || 1);

        bill += (price - discount) * quantity;

    });

    // Add platform fee
    if (user.cart.length > 0) {
        bill += 20;
    }

    res.render("cart", {
        user,
        bill
    });

});


// ADD TO CART
router.get("/addtocart/:id", isLoggedin, async (req, res) => {

    let product = await productModel.findById(req.params.id);

    if (!product) {
        req.flash("error", "Product not found");
        return res.redirect("/shop");
    }

    let user = await userModel.findOne({
        email: req.user.email
    });

    if (!user) {
        return res.redirect("/");
    }

    // Remove invalid old cart entries
    user.cart = user.cart.filter((item) => item.product);

    // Check whether product already exists in cart
    let index = user.cart.findIndex((item) => {

        return item.product.toString() === req.params.id;

    });

    if (index === -1) {

        // Add new product
        user.cart.push({
            product: product._id,
            quantity: 1
        });

    } else {

        // Increase quantity if product already exists
        user.cart[index].quantity += 1;

    }

    await user.save();

    req.flash("success", "Added to cart");

    res.redirect("/shop");

});

// CHECKOUT PAGE
router.get("/checkout", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    }).populate("cart.product");

    if (!user || user.cart.length === 0) {
        return res.redirect("/shop");
    }

    let bill = 0;

    user.cart.forEach((item) => {
        if (item.product) {
            bill += (Number(item.product.price) -
                Number(item.product.discount || 0)) *
                Number(item.quantity || 1);
        }
    });

    bill += 20;

    res.render("checkout", {
        user,
        bill
    });

});

// INCREASE QUANTITY
router.post("/increase/:id", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    });

    if (!user) {
        return res.redirect("/");
    }

    let item = user.cart.find((item) => {

        return item.product &&
            item.product.toString() === req.params.id;

    });

    if (item) {
        item.quantity = Number(item.quantity || 1) + 1;
    }

    await user.save();

    res.redirect("/cart");

});


// DECREASE QUANTITY
router.post("/decrease/:id", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    });

    if (!user) {
        return res.redirect("/");
    }

    let item = user.cart.find((item) => {

        return item.product &&
            item.product.toString() === req.params.id;

    });

    if (item && item.quantity > 1) {
        item.quantity -= 1;
    }

    await user.save();

    res.redirect("/cart");

});


// REMOVE FROM CART
router.post("/removefromcart/:id", isLoggedin, async (req, res) => {

    let user = await userModel.findOne({
        email: req.user.email
    });

    if (!user) {
        return res.redirect("/");
    }

    user.cart = user.cart.filter((item) => {

        return item.product &&
            item.product.toString() !== req.params.id;

    });

    await user.save();

    res.redirect("/cart");

});

// PLACE ORDER
router.post("/placeorder", isLoggedin, async (req, res) => {

    try {

        let user = await userModel.findOne({
            email: req.user.email
        }).populate("cart.product");

        if (!user || user.cart.length === 0) {
            return res.redirect("/shop");
        }

        let {
            fullname,
            phone,
            address,
            city,
            state,
            pincode,
            paymentMethod
        } = req.body;

        let bill = 0;

        let products = user.cart.map(item => {

            let price = Number(item.product.price);
            let discount = Number(item.product.discount || 0);
            let quantity = Number(item.quantity);

            bill += (price - discount) * quantity;

            return {
                product: item.product._id,
                name: item.product.name,
                price: price - discount,
                quantity
            };

        });

        bill += 20;

        // CASH ON DELIVERY
        if (paymentMethod === "COD") {

            user.orders.push({

                products,
                fullname,
                phone,
                address,
                city,
                state,
                pincode,
                totalAmount: bill,
                paymentMethod: "COD",
                paymentStatus: "Pending",
                orderStatus: "Placed",
                createdAt: new Date()

            });

            user.cart = [];

            await user.save();

            return res.redirect("/shop");

        }

        // ONLINE PAYMENT
        // ONLINE PAYMENT
if (paymentMethod === "ONLINE") {

    let order = await razorpay.orders.create({

        amount: Math.round(bill * 100),

        currency: "INR",

        receipt: "order_" + Date.now()

    });

    req.session.pendingOrder = {
        razorpayOrderId: order.id,
        fullname,
        phone,
        address,
        city,
        state,
        pincode
    };

    return res.render("payment", {
        order,
        key: process.env.RAZORPAY_KEY_ID
    });

}

        res.redirect("/checkout");

    } catch (err) {

        console.log(err);
        res.status(500).send("Order placement failed");

    }

});


// VERIFY RAZORPAY PAYMENT
router.post("/verify-payment", isLoggedin, async (req, res) => {

    try {

        const {
            razorpay_payment_id,
            razorpay_order_id,
            razorpay_signature
        } = req.body;

        let pendingOrder = req.session.pendingOrder;

        if (!pendingOrder ||
            pendingOrder.razorpayOrderId !== razorpay_order_id) {
            return res.status(400).send("Invalid order");
        }

        // VERIFY PAYMENT SIGNATURE
        const body = razorpay_order_id + "|" + razorpay_payment_id;

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body)
            .digest("hex");

        const signatureBuffer = Buffer.from(expectedSignature);
        const receivedBuffer = Buffer.from(razorpay_signature || "");

        if (
            signatureBuffer.length !== receivedBuffer.length ||
            !crypto.timingSafeEqual(signatureBuffer, receivedBuffer)
        ) {
            return res.status(400).send("Payment verification failed");
        }

        // GET USER AND CART
        let user = await userModel.findOne({
            email: req.user.email
        }).populate("cart.product");

        if (!user || user.cart.length === 0) {
            return res.status(400).send("Cart is empty");
        }

        // CALCULATE TOTAL AND PRODUCTS
        let bill = 0;

        let products = user.cart.map(item => {

            let price = Number(item.product.price);
            let discount = Number(item.product.discount || 0);
            let quantity = Number(item.quantity || 1);

            bill += (price - discount) * quantity;

            return {
                product: item.product._id,
                name: item.product.name,
                price: price - discount,
                quantity
            };

        });

        bill += 20;

        // SAVE ORDER
        user.orders.push({

            products,
            fullname: pendingOrder.fullname,
            phone: pendingOrder.phone,
            address: pendingOrder.address,
            city: pendingOrder.city,
            state: pendingOrder.state,
            pincode: pendingOrder.pincode,
            totalAmount: bill,
            paymentMethod: "ONLINE",
            paymentStatus: "Paid",
            orderStatus: "Placed",
            razorpayPaymentId: razorpay_payment_id,
            razorpayOrderId: razorpay_order_id,
            createdAt: new Date()

        });

        // CLEAR CART
        user.cart = [];

        await user.save();

        delete req.session.pendingOrder;

        res.send("/shop");

    } catch (err) {

        console.log(err);
        res.status(500).send("Payment verification error");

    }

});


// LOGOUT
router.get("/logout", isLoggedin, function (req, res) {

    res.clearCookie("token");

    res.redirect("/");

});


module.exports = router;
