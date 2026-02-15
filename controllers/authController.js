const bcrypt = require("bcrypt");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
} = require("@simplewebauthn/server");

const { v4: uuidv4 } = require("uuid");

// Temporary in-memory challenge storage (for development only)
const challenges = new Map();

/* =========================
   NORMAL AUTH
========================= */

exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const newUser = new User({
      name,
      email,
      passwordHash,
    });

    await newUser.save();

    res.status(201).json({
      message: "User registered successfully",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate JWT
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({
      message: "Login successful",
      token,
      userId: user._id,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};

/* =========================
   WEBAUTHN - REGISTER
========================= */

// STEP 5 - Generate Registration Options
exports.generateRegisterOptions = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const options = generateRegistrationOptions({
      rpName: process.env.RP_NAME,
      rpID: process.env.RP_ID,
      userID: user._id.toString(),
      userName: user.email,
      timeout: 60000,
      attestationType: "none",
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
      },
    });

    // Save challenge temporarily
    challenges.set(user.email, options.challenge);

    res.json(options);
  } catch (error) {
    res.status(500).json({ message: "Error generating options", error });
  }
};

// STEP 6 - Verify Registration
exports.verifyRegister = async (req, res) => {
  try {
    const { email, credential } = req.body;

    const expectedChallenge = challenges.get(email);

    if (!expectedChallenge) {
      return res.status(400).json({ message: "Challenge not found" });
    }

    const verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge,
      expectedOrigin: process.env.ORIGIN,
      expectedRPID: process.env.RP_ID,
    });

    if (verification.verified) {
      const { credentialPublicKey, credentialID, counter } =
        verification.registrationInfo;

      await User.updateOne(
        { email },
        {
          webAuthnCredential: {
            credentialID,
            publicKey: credentialPublicKey,
            counter,
          },
        },
      );

      challenges.delete(email);

      return res.json({ message: "Fingerprint registered successfully" });
    }

    res.status(400).json({ message: "Verification failed" });
  } catch (error) {
    res.status(500).json({ message: "Verification error", error });
  }
};
