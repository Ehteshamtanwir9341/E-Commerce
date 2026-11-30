// mongoose is a library that helps Node.js communicate with MongoDB.
const mongoose = require('mongoose');
const config = require("config");
// get configuration settings

const dbgr = require("debug")("development:mongoose");
// this package helps us display debugging messages in the terminal.
// It creates a debug function.
// "development:mongoose" is the name of that function.

mongoose
.connect(`${config.get("MONGODB_URI")}/E-Commerce`)
.then(function() {
    dbgr("connected");
})
.catch(function(err){
    dbgr(err);
})

module.exports = mongoose.connection;
// module.exports allows other files to access the database connection.