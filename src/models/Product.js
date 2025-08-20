const pool = require("../database/connection")
const { v4: uuidv4 } = require("uuid")

class Product {
    static async findAll() {
        try {
            const [rows] = await pool.execute("SELECT * FROM products ORDER BY name")
            return rows.map((row) => ({
                id: row.id,
                name: row.name,
                unitPrice: Number.parseFloat(row.unit_price),
            }))
        } catch (error) {
            throw new Error(`Error fetching products: ${error.message}`)
        }
    }

    static async findById(id) {
        try {
            const [rows] = await pool.execute("SELECT * FROM products WHERE id = ?", [id])

            if (rows.length === 0) {
                return null
            }

            const row = rows[0]
            return {
                id: row.id,
                name: row.name,
                unitPrice: Number.parseFloat(row.unit_price),
            }
        } catch (error) {
            throw new Error(`Error fetching product: ${error.message}`)
        }
    }

    static async create(productData) {
        try {
            const id = uuidv4()
            const { name, unitPrice } = productData

            await pool.execute("INSERT INTO products (id, name, unit_price) VALUES (?, ?, ?)", [id, name, unitPrice])

            return await Product.findById(id)
        } catch (error) {
            throw new Error(`Error creating product: ${error.message}`)
        }
    }

    static async update(id, productData) {
        try {
            const { name, unitPrice } = productData

            const [result] = await pool.execute("UPDATE products SET name = ?, unit_price = ? WHERE id = ?", [
                name,
                unitPrice,
                id,
            ])

            if (result.affectedRows === 0) {
                return null
            }

            return await Product.findById(id)
        } catch (error) {
            throw new Error(`Error updating product: ${error.message}`)
        }
    }

    static async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM products WHERE id = ?", [id])
            return result.affectedRows > 0
        } catch (error) {
            throw new Error(`Error deleting product: ${error.message}`)
        }
    }
}

module.exports = Product
