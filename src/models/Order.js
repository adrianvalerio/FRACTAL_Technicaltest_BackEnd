const pool = require("../database/connection")
const { v4: uuidv4 } = require("uuid")

class Order {
    static async findAll() {
        try {
            const [rows] = await pool.execute(`
                SELECT
                    o.*,
                    CONCAT('[', GROUP_CONCAT(
                            JSON_OBJECT(
                                    'id', op.id,
                                    'productId', op.product_id,
                                    'quantity', op.quantity,
                                    'totalPrice', op.total_price,
                                    'product', JSON_OBJECT(
                                            'id', p.id,
                                            'name', REPLACE(p.name, '"', ''),
                                            'unitPrice', p.unit_price
                                               )
                            )
                                ), ']') as products_json
                FROM orders o
                         LEFT JOIN order_products op ON o.id = op.order_id
                         LEFT JOIN products p ON op.product_id = p.id
                GROUP BY o.id
                ORDER BY o.created_at DESC
            `)

            return rows.map((row) => ({
                id: row.id,
                orderNumber: row.order_number,
                date: row.date,
                totalProducts: row.total_products,
                finalPrice: Number.parseFloat(row.final_price),
                status: row.status,
                products: row.products_json ? JSON.parse(row.products_json) : [],            }))
        } catch (error) {
            throw new Error(`Error fetching orders: ${error.message}`)
        }
    }

    static async findById(id) {
        try {
            const [rows] = await pool.execute(
                `
                SELECT
                     o.*,
                     CONCAT('[', GROUP_CONCAT(
                             JSON_OBJECT(
                                     'id', op.id,
                                     'productId', op.product_id,
                                     'quantity', op.quantity,
                                     'totalPrice', op.total_price,
                                     'product', JSON_OBJECT(
                                             'id', p.id,
                                             'name', REPLACE(p.name, '"', ''),
                                             'unitPrice', p.unit_price
                                                )
                             )
                                 ), ']') as products_json
                 FROM orders o
                          LEFT JOIN order_products op ON o.id = op.order_id
                          LEFT JOIN products p ON op.product_id = p.id
                 GROUP BY o.id
                 ORDER BY o.created_at DESC
                `,
                [id],
            )

            if (rows.length === 0) {
                return null
            }

            const row = rows[0]
            return {
                id: row.id,
                orderNumber: row.order_number,
                date: row.date,
                totalProducts: row.total_products,
                finalPrice: Number.parseFloat(row.final_price),
                status: row.status,
                products: row.products_json ? JSON.parse(row.products_json) : [],            }
        } catch (error) {
            throw new Error(`Error fetching order: ${error.message}`)
        }
    }

    static async create(orderData) {
        const connection = await pool.getConnection()

        try {
            await connection.beginTransaction()

            const orderId = uuidv4()
            const { orderNumber, products } = orderData
            const date = new Date().toISOString().split("T")[0]

            console.log("[DEBUG] Creating order with ID:", orderId)
            console.log("[DEBUG] Order data:", { orderNumber, products })

            // Calculate totals
            let totalProducts = 0
            let finalPrice = 0

            // Get product prices
            const productPrices = {}
            for (const product of products) {
                console.log("[DEBUG] Looking up price for product:", product.productId)
                const [priceRows] = await connection.execute("SELECT unit_price FROM products WHERE id = ?", [
                    product.productId,
                ])
                console.log("[DEBUG] Price query result:", priceRows)

                if (priceRows.length > 0) {
                    productPrices[product.productId] = Number.parseFloat(priceRows[0].unit_price)
                    totalProducts += product.quantity
                    finalPrice += productPrices[product.productId] * product.quantity
                    console.log("[DEBUG] Product found - Price:", productPrices[product.productId])
                } else {
                    console.log("[DEBUG] Product not found:", product.productId)
                    throw new Error(`Product with ID ${product.productId} not found`)
                }
            }

            console.log("[DEBUG] Calculated totals - Products:", totalProducts, "Price:", finalPrice)

            // Create order
            await connection.execute(
                "INSERT INTO orders (id, order_number, date, total_products, final_price, status) VALUES (?, ?, ?, ?, ?, ?)",
                [orderId, orderNumber, date, totalProducts, finalPrice, "Pending"],
            )

            // Create order products
            for (const product of products) {
                const orderProductId = uuidv4()
                const totalPrice = productPrices[product.productId] * product.quantity

                await connection.execute(
                    "INSERT INTO order_products (id, order_id, product_id, quantity, total_price) VALUES (?, ?, ?, ?, ?)",
                    [orderProductId, orderId, product.productId, product.quantity, totalPrice],
                )
            }

            await connection.commit()
            console.log("[DEBUG] Order created successfully, fetching final result...")
            return await Order.findById(orderId)
        } catch (error) {
            await connection.rollback()
            console.error("[DEBUG] Error in Order.create:", error.message)
            throw new Error(`Error creating order: ${error.message}`)
        } finally {
            connection.release()
        }
    }

    static async update(id, orderData) {
        const connection = await pool.getConnection()

        try {
            await connection.beginTransaction()

            const { orderNumber, products } = orderData

            // Delete existing order products
            await connection.execute("DELETE FROM order_products WHERE order_id = ?", [id])

            // Calculate new totals
            let totalProducts = 0
            let finalPrice = 0

            // Get product prices
            const productPrices = {}
            for (const product of products) {
                const [priceRows] = await connection.execute("SELECT unit_price FROM products WHERE id = ?", [
                    product.productId,
                ])

                if (priceRows.length > 0) {
                    productPrices[product.productId] = Number.parseFloat(priceRows[0].unit_price)
                    totalProducts += product.quantity
                    finalPrice += productPrices[product.productId] * product.quantity
                } else {
                    throw new Error(`Product with ID ${product.productId} not found`)
                }
            }

            // Update order
            await connection.execute("UPDATE orders SET order_number = ?, total_products = ?, final_price = ? WHERE id = ?", [
                orderNumber,
                totalProducts,
                finalPrice,
                id,
            ])

            // Create new order products
            for (const product of products) {
                const orderProductId = uuidv4()
                const totalPrice = productPrices[product.productId] * product.quantity

                await connection.execute(
                    "INSERT INTO order_products (id, order_id, product_id, quantity, total_price) VALUES (?, ?, ?, ?, ?)",
                    [orderProductId, id, product.productId, product.quantity, totalPrice],
                )
            }

            await connection.commit()
            return await Order.findById(id)
        } catch (error) {
            await connection.rollback()
            throw new Error(`Error updating order: ${error.message}`)
        } finally {
            connection.release()
        }
    }

    static async delete(id) {
        try {
            const [result] = await pool.execute("DELETE FROM orders WHERE id = ?", [id])
            return result.affectedRows > 0
        } catch (error) {
            throw new Error(`Error deleting order: ${error.message}`)
        }
    }

    static async updateStatus(id, status) {
        try {
            const [result] = await pool.execute("UPDATE orders SET status = ? WHERE id = ?", [status, id])

            if (result.affectedRows === 0) {
                return null
            }

            return await Order.findById(id)
        } catch (error) {
            throw new Error(`Error updating order status: ${error.message}`)
        }
    }
}

module.exports = Order
