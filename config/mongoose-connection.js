const mongoose = require('mongoose');

mongoose
.connect(`${process.env.MONGODB_URI}/E-Commerce`)
.then(function() {
    console.log("MongoDB Atlas connected");
})
.catch(function(err) {
    console.log("MongoDB connection error:", err);
});

module.exports = mongoose.connection;