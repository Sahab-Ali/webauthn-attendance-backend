const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  generateRegisterOptions,
  verifyRegister,
} = require("../controllers/authController");

// Normal auth
router.post("/signup", signup);
router.post("/login", login);

// WebAuthn registration routes
router.post("/register-options", generateRegisterOptions);
router.post("/register-verify", verifyRegister);

module.exports = router;
