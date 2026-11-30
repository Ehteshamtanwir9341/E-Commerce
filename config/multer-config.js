const multer = require("multer");
// imports the multer library.
// multer helps us upload files [like profile pictures].

const storage = multer.memoryStorage();
// stores uploaded files temporarily in RAM (memory).
const upload = multer({ storage: storage });
// create an upload system using multer and tell it 
// where to store uploaded files."

module.exports = upload;
// exports upload so other files can use it.
