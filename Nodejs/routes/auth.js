const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

const MIN_PASSWORD = 6;

function validateEmail(email) {
    return typeof email === "string" && email.includes("@");
}

function validatePassword(password) {
    return typeof password === "string" && password.length >= MIN_PASSWORD;
}

function requireJwt(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
        return res.status(401).json({ message: "Missing or invalid Authorization header" });
    }
    if (!process.env.JWT_SECRET) {
        console.error("Missing JWT_SECRET in environment variables");
        return res.status(500).json({ message: "Server configuration error" });
    }
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

router.post("/register", async (req, res) => {
    const { email, password } = req.body;

    if (!validateEmail(email) || !validatePassword(password)) {
        return res
            .status(400)
            .json({ message: "Email must be valid and password min 6 characters" });
    }

    try {
        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({ message: "Email already registered" });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({ email, passwordHash });

        return res.status(201).json({ message: "User registered", userId: user._id });
    } catch (err) {
        console.error("Register error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;

    if (!validateEmail(email) || !validatePassword(password)) {
        return res
            .status(400)
            .json({ message: "Email must be valid and password min 6 characters" });
    }

    if (!process.env.JWT_SECRET) {
        console.error("Missing JWT_SECRET in environment variables");
        return res.status(500).json({ message: "Server configuration error" });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        return res.json({ message: "Logged in", token });
    } catch (err) {
        console.error("Login error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/me", requireJwt, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-passwordHash");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.json({ user });
    } catch (err) {
        console.error("Me error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;

