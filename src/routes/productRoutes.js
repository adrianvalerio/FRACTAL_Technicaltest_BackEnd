const express = require("express")
const Product = require("../models/Product")

const router = express.Router()

// GET /api/products - Get all products
router.get("/", async (req, res) => {
    try {
        const products = await Product.findAll()
        res.json(products)
    } catch (error) {
        console.error("Error in GET /products:", error)
        res.status(500).json({ error: error.message })
    }
})

// GET /api/products/:id - Get product by ID
router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)

        if (!product) {
            return res.status(404).json({ error: "Product not found" })
        }

        res.json(product)
    } catch (error) {
        console.error("Error in GET /products/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

// POST /api/products - Create new product
router.post("/", async (req, res) => {
    try {
        const { name, unitPrice } = req.body

        // Validation
        if (!name || unitPrice === undefined || unitPrice <= 0) {
            return res.status(400).json({
                error: "Product name and positive unit price are required",
            })
        }

        const product = await Product.create({ name, unitPrice })
        res.status(201).json(product)
    } catch (error) {
        console.error("Error in POST /products:", error)
        res.status(500).json({ error: error.message })
    }
})

// PUT /api/products/:id - Update product
router.put("/:id", async (req, res) => {
    try {
        const { name, unitPrice } = req.body

        // Validation
        if (!name || unitPrice === undefined || unitPrice <= 0) {
            return res.status(400).json({
                error: "Product name and positive unit price are required",
            })
        }

        const product = await Product.update(req.params.id, { name, unitPrice })

        if (!product) {
            return res.status(404).json({ error: "Product not found" })
        }

        res.json(product)
    } catch (error) {
        console.error("Error in PUT /products/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

// DELETE /api/products/:id - Delete product
router.delete("/:id", async (req, res) => {
    try {
        const deleted = await Product.delete(req.params.id)

        if (!deleted) {
            return res.status(404).json({ error: "Product not found" })
        }

        res.status(204).send()
    } catch (error) {
        console.error("Error in DELETE /products/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
