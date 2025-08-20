const express = require("express")
const Order = require("../models/Order")
const Product = require("../models/Product")

const router = express.Router()

// GET /api/orders - Get all orders
router.get("/", async (req, res) => {
    try {
        const orders = await Order.findAll()
        res.json(orders)
    } catch (error) {
        console.error("Error in GET /orders:", error)
        res.status(500).json({ error: error.message })
    }
})

// GET /api/orders/:id - Get order by ID
router.get("/:id", async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)

        if (!order) {
            return res.status(404).json({ error: "Order not found" })
        }

        res.json(order)
    } catch (error) {
        console.error("Error in GET /orders/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

// POST /api/orders - Create new order
router.post("/", async (req, res) => {
    try {
        console.log("[DEBUG] POST /orders - Request body:", req.body)

        const { orderNumber, products } = req.body

        // Basic validation
        if (!orderNumber || !Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                error: "Order number and products array are required",
            })
        }

        // Validate and enrich products
        let total = 0
        const validatedProducts = []

        for (const p of products) {
            if (!p.productId || !p.quantity || p.quantity <= 0) {
                return res.status(400).json({
                    error: "Each product must have productId and positive quantity",
                })
            }

            const dbProduct = await Product.findById(p.productId)
            if (!dbProduct) {
                return res.status(400).json({
                    error: `Product with id ${p.productId} not found`,
                })
            }

            const productTotal = dbProduct.unitPrice * p.quantity
            total += productTotal

            validatedProducts.push({
                productId: dbProduct.id,
                name: dbProduct.name,
                unitPrice: dbProduct.unitPrice,
                quantity: p.quantity,
                subtotal: productTotal,
            })
        }

        // Create order
        const newOrder = await Order.create({
            orderNumber,
            products: validatedProducts,
            total,
            status: "Pending",
            createdAt: new Date(),
        })

        console.log("[DEBUG] Order created:", newOrder)
        res.status(201).json(newOrder)
    } catch (error) {
        console.error("[ERROR] Exception in POST /orders:", error)
        res.status(500).json({ error: "Internal Server Error", details: error.message })
    }
})

// PUT /api/orders/:id - Update order
router.put("/:id", async (req, res) => {
    try {
        const { orderNumber, products } = req.body

        const existingOrder = await Order.findById(req.params.id)
        if (!existingOrder) {
            return res.status(404).json({ error: "Order not found" })
        }

        if (existingOrder.status === "Completed") {
            return res.status(400).json({ error: "Cannot modify completed orders" })
        }

        if (!orderNumber || !Array.isArray(products) || products.length === 0) {
            return res.status(400).json({
                error: "Order number and products array are required",
            })
        }

        const updatedOrder = await Order.update(req.params.id, { orderNumber, products })
        res.json(updatedOrder)
    } catch (error) {
        console.error("Error in PUT /orders/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

// PATCH /api/orders/:id/status - Update order status
router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body

        if (!status || !["Pending", "InProgress", "Completed"].includes(status)) {
            return res.status(400).json({
                error: "Valid status is required (Pending, InProgress, Completed)",
            })
        }

        const order = await Order.updateStatus(req.params.id, status)

        if (!order) {
            return res.status(404).json({ error: "Order not found" })
        }

        res.json(order)
    } catch (error) {
        console.error("Error in PATCH /orders/:id/status:", error)
        res.status(500).json({ error: error.message })
    }
})

// DELETE /api/orders/:id - Delete order
router.delete("/:id", async (req, res) => {
    try {
        const deleted = await Order.delete(req.params.id)

        if (!deleted) {
            return res.status(404).json({ error: "Order not found" })
        }

        res.status(204).send()
    } catch (error) {
        console.error("Error in DELETE /orders/:id:", error)
        res.status(500).json({ error: error.message })
    }
})

module.exports = router
