const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const ownerModel = require("./models/owner-model");

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const email = "admin@solex.com";
        const password = "Admin@12345";

        const existingOwner = await ownerModel.findOne({ email });

        if (existingOwner) {
            console.log("Admin already exists!");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await ownerModel.create({
            fullname: "SoleX Admin",
            email: email,
            password: hashedPassword
        });

        console.log("Admin created successfully!");

    } catch (error) {
        console.log(error);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
