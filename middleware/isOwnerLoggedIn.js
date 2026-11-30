
const jwt = require("jsonwebtoken");
const ownerModel = require("../models/owner-model");

module.exports = async function (req, res, next) {

    if (!req.cookies.ownerToken) {
        return res.redirect("/owners/login");
    }

    try {
        let decoded = jwt.verify(
            req.cookies.ownerToken,
            process.env.JWT_KEY
        );

        let owner = await ownerModel
            .findById(decoded.ownerId)
            .select("-password");

        if (!owner) {
            res.clearCookie("ownerToken");
            return res.redirect("/owners/login");
        }

        req.owner = owner;
        next();

    } catch (err) {
        res.clearCookie("ownerToken");
        return res.redirect("/owners/login");
    }
};
