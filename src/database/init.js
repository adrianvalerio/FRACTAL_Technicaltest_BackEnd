const mysql = require("mysql2/promise")
const dotenv = require("dotenv")

dotenv.config()

async function initializeDatabase() {
    let connection

    try {
        // Connect without database first
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || "localhost",
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "Madagascar12$",
        })

        // Create database if it doesn't exist
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || "order_management"}`)
        console.log("✅ Database created/verified")

        // Use the database
        await connection.query(`USE ${process.env.DB_NAME || "order_management"}`)

        // Create products table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS products (
                                                    id VARCHAR(36) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                unit_price DECIMAL(10, 2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
        `)

        // Create orders table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS orders (
                                                  id VARCHAR(36) PRIMARY KEY,
                order_number VARCHAR(100) NOT NULL UNIQUE,
                date DATE NOT NULL,
                total_products INT DEFAULT 0,
                final_price DECIMAL(10, 2) DEFAULT 0.00,
                status ENUM('Pending', 'InProgress', 'Completed') DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
        `)

        // Create order_products table (junction table)
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS order_products (
                                                          id VARCHAR(36) PRIMARY KEY,
                order_id VARCHAR(36) NOT NULL,
                product_id VARCHAR(36) NOT NULL,
                quantity INT NOT NULL,
                total_price DECIMAL(10, 2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
                )
        `)

        console.log("✅ Tables created successfully")

        // Insert sample products
        const sampleProducts = [
            { id: "1", name: "Product A", unit_price: 99.99 },
            { id: "2", name: "Product B", unit_price: 149.99 },
            { id: "3", name: "Product C", unit_price: 199.99 },
        ]

        for (const product of sampleProducts) {
            await connection.execute("INSERT IGNORE INTO products (id, name, unit_price) VALUES (?, ?, ?)", [
                product.id,
                product.name,
                product.unit_price,
            ])
        }

        console.log("✅ Sample products inserted")
        console.log("🎉 Database initialization completed successfully!")
    } catch (error) {
        console.error("❌ Database initialization failed:", error)
    } finally {
        if (connection) {
            await connection.end()
        }
    }
}

// Run initialization
initializeDatabase()
