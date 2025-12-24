const express = require("express");
const jwt = require("jsonwebtoken");
const Todo = require("../models/Todo");

const router = express.Router();

// Middleware to verify JWT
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

// GET all todos for logged-in user
router.get("/", requireJwt, async (req, res) => {
    try {
        const todos = await Todo.find({ userId: req.user.userId }).sort({ createdAt: -1 });
        return res.json({ todos });
    } catch (err) {
        console.error("Get todos error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// POST create a new todo
router.post("/", requireJwt, async (req, res) => {
    const { title, description } = req.body;

    if (!title || typeof title !== "string" || title.trim() === "") {
        return res.status(400).json({ message: "Title is required" });
    }

    try {
        const todo = await Todo.create({
            userId: req.user.userId,
            title: title.trim(),
            description: description || "",
        });

        return res.status(201).json({ message: "Todo created", todo });
    } catch (err) {
        console.error("Create todo error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// GET single todo by ID
router.get("/:id", requireJwt, async (req, res) => {
    try {
        const todo = await Todo.findById(req.params.id);

        if (!todo) {
            return res.status(404).json({ message: "Todo not found" });
        }

        // Check if user owns this todo
        if (todo.userId.toString() !== req.user.userId) {
            return res.status(403).json({ message: "Access denied" });
        }

        return res.json({ todo });
    } catch (err) {
        console.error("Get todo error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// PUT update a todo
router.put("/:id", requireJwt, async (req, res) => {
    const { title, description, completed } = req.body;

    try {
        const todo = await Todo.findById(req.params.id);

        if (!todo) {
            return res.status(404).json({ message: "Todo not found" });
        }

        // Check if user owns this todo
        if (todo.userId.toString() !== req.user.userId) {
            return res.status(403).json({ message: "Access denied" });
        }

        // Update fields if provided
        if (title !== undefined) {
            if (typeof title !== "string" || title.trim() === "") {
                return res.status(400).json({ message: "Title must be a non-empty string" });
            }
            todo.title = title.trim();
        }

        if (description !== undefined) {
            todo.description = description || "";
        }

        if (completed !== undefined) {
            todo.completed = Boolean(completed);
        }

        await todo.save();
        return res.json({ message: "Todo updated", todo });
    } catch (err) {
        console.error("Update todo error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// DELETE a todo
router.delete("/:id", requireJwt, async (req, res) => {
    try {
        const todo = await Todo.findById(req.params.id);

        if (!todo) {
            return res.status(404).json({ message: "Todo not found" });
        }

        // Check if user owns this todo
        if (todo.userId.toString() !== req.user.userId) {
            return res.status(403).json({ message: "Access denied" });
        }

        await Todo.findByIdAndDelete(req.params.id);
        return res.json({ message: "Todo deleted" });
    } catch (err) {
        console.error("Delete todo error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
});

module.exports = router;
