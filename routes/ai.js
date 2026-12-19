const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const aiController = require("../controllers/ai");

router.post("/chat", wrapAsync(aiController.chat));

module.exports = router;
