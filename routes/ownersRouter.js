

const express = require("express");
const router = express.Router();
console.log("NODE_ENV:", process.env.NODE_ENV);

const ownerModel = require("../models/owner-model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const isOwnerLoggedIn = require("../middleware/isOwnerLoggedIn");


// CREATE FIRST OWNER
if (process.env.NODE_ENV === "development") {

    router.post("/create", async function (req, res) {
        try {
            let owners = await ownerModel.find();

            if (owners.length > 0) {
                return res.status(403).send(
                    "You don't have permission to create a new owner."
                );
            }

            let { fullname, email, password } = req.body;

            let hashedPassword = await bcrypt.hash(password, 10);

            let createdOwner = await ownerModel.create({
                fullname,
                email,
                password: hashedPassword
            });

            // Generate login token
            let token = jwt.sign(
                { email: createdOwner.email, ownerId: createdOwner._id },
                process.env.JWT_KEY
            );

            res.cookie("ownerToken", token, {
                httpOnly: true,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production"
            });

            // Redirect to product creation page
            res.redirect("/owners/admin");

        } catch (err) {
            res.status(500).send(err.message);
        }
    });

}


// ADMIN LOGIN PAGE
router.get("/login", function (req, res) {
    res.render("owner-login", { error: "" });
});


// ADMIN LOGIN
router.post("/login", async function (req, res) {
    try {
        let { email, password } = req.body;

        let owner = await ownerModel.findOne({ email });

        if (!owner) {
            return res.render("owner-login", {
                error: "Invalid email or password"
            });
        }

        let isMatch = await bcrypt.compare(password, owner.password);

        if (!isMatch) {
            return res.render("owner-login", {
                error: "Invalid email or password"
            });
        }

        let token = jwt.sign(
            { email: owner.email, ownerId: owner._id },
            process.env.JWT_KEY
        );

        res.cookie("ownerToken", token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        });

        res.redirect("/owners/admin");

    } catch (err) {
        console.log(err);
        res.status(500).send("Something went wrong");
    }
});


// ADMIN DASHBOARD / PRODUCT CREATION PAGE
router.get("/admin", isOwnerLoggedIn, function (req, res) {

    let success = req.flash("success");

    res.render("createproducts", {
        success: success
    });

});


// ADMIN LOGOUT
router.get("/logout", function (req, res) {
    res.clearCookie("ownerToken");
    res.redirect("/");
});


// ADMIN REGISTER PAGE
router.get("/register", async function (req, res) {

    let owners = await ownerModel.find();

    if (owners.length > 0) {
        return res.send("Admin account already exists.");
    }

    res.render("owner-register");

});

console.log("Owners POST routes:", router.stack
    .filter(r => r.route)
    .map(r => ({
        path: r.route.path,
        method: Object.keys(r.route.methods)
    }))
);
module.exports = router;
