const userModel = require("../models/user-model");

const bcrypt = require("bcrypt");

const jwt = require("jsonwebtoken");

const { generateToken } = require("../utils/generateToken");




module.exports.registerUser = async function (req, res) {
    try {
        let { email, password, fullname } = req.body;
        let user = await userModel.findOne({email: email});
        

        if (user) {
        return res.status(401).send("you already have an account, please login.");

        }

    
        bcrypt.genSalt(10, function (err, salt) {
        bcrypt.hash(password, salt, async function (err, hash) {
            if(err) {
                return res.send(err.message);
            } else {
    
                let user = await userModel.create({
                    email,
                    password: hash,
                    fullname,
                });
        

        let token = generateToken(user);
        res.cookie("token", token);
        

        res.send("user created successfully");
            }
        });
    });
    

    } catch (err) {
        return res.status(500).send(err.message);
    }
};


// loginUser – Login existing user.
// This function runs when the user tries to log in.
module.exports.loginUser = async function (req, res) {
    // Gets login details from the form.
    let { email, password } = req.body;
    
    // Checks whether the email exists in MongoDB.
    let user = await userModel.findOne({ email: email });
    if(!user) {
        return res.send("Email or Password incorrect");
    } 
    
    // password → Password entered by the user.
    // user.password → Hashed password stored in MongoDB.
    bcrypt.compare(password, user.password, function(err, result){
        if(result) {
            // generate JWT token.
            let token = generateToken(user);
            // store token in browser cookie.
            res.cookie("token", token);
            // redirect user to /shop.
            res.redirect("/shop");
        }
        else {
            return res.send("Email or Password incorrect");
        }
    });
};

module.exports.logout = function (req, res) {
    // clears the token cookie's value.
    res.cookie("token", "");
    // Sends the user back to the home page.
    res.redirect("/");
}