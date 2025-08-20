const mysql = require("mysql2/promise")
const dotenv = require("dotenv")

dotenv.config()

const dbConfig = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "Madagascar12$",
    database: process.env.DB_NAME || "order_management",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
}

const pool = mysql.createPool(dbConfig)

// Test connection
async function testConnection() {
    try {
        const connection = await pool.getConnection()
        console.log("✅ Database connected successfully")
        connection.release()
    } catch (error) {
        console.error("❌ Database connection failed:", error.message)
    }
}

testConnection()

module.exports = pool
