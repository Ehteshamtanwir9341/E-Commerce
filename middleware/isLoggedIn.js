

const jwt = require("jsonwebtoken");
const userModel = require("../models/user-model");

module.exports = async function (req, res, next) {

    if (!req.cookies.token) {
        return res.redirect("/");
    }

    try {
        let decoded = jwt.verify(
            req.cookies.token,
            process.env.JWT_KEY
        );

        let user = await userModel
            .findById(decoded.id)
            .select("-password");

        if (!user) {
            res.clearCookie("token");
            return res.redirect("/");
        }

        req.user = user;
        next();

    } catch (err) {
        res.clearCookie("token");
        return res.redirect("/");
    }
};
