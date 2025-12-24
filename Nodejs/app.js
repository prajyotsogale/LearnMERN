require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const authRoutes = require("./routes/auth");
const todoRoutes = require("./routes/todos");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/auth", authRoutes);
app.use("/api/todos", todoRoutes);

// Root route - serve welcome page
app.get("/", (req, res) => {
    return res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Serve specific HTML pages for friendly routes
app.get("/registration", (req, res) => {
    return res.sendFile(path.join(__dirname, "public", "registration.html"));
});

app.get("/login", (req, res) => {
    return res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/dashboard", (req, res) => {
    return res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

async function start() {
    if (!process.env.MONGODB_URI) {
        console.error("Missing MONGODB_URI in environment variables");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB");

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (err) {
        console.error("Failed to connect to MongoDB", err);
        process.exit(1);
    }
}

start();