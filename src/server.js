const express = require("express")
const cors = require("cors")
const dotenv = require("dotenv")
const orderRoutes = require("./routes/orderRoutes")
const productRoutes = require("./routes/productRoutes")

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3002

// Middleware
app.use(cors())
app.use(express.json())

// Routes
app.use("/api/orders", orderRoutes)
app.use("/api/products", productRoutes)

// Health check
app.get("/api/health", (req, res) => {
    res.json({ status: "OK", message: "Order Management API is running" })
})

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack)
    res.status(500).json({ error: "Something went wrong!" })
})

// 404 handler
app.use("*", (req, res) => {
    res.status(404).json({ error: "Route not found" })
})

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`)
    console.log(`Health check: http://localhost:${PORT}/api/health`)
})
