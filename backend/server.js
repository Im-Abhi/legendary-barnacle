const express = require("express");
const cors = require("cors");

const { dbClient, connectDB } = require("./db");
const { addClient, broadcast } = require("./sse");

const app = express();

app.use(express.json());
app.use(cors());

// SSE Endpoint
app.get("/api/stream", addClient);

// Start DB
connectDB().then(() => {
	dbClient
		.query("LISTEN order_changed")
		.then(() =>
			console.log(
				"Listening on channel: order_changed"
			)
		)
		.catch((err) =>
			console.error("LISTEN failed:", err)
		);

	dbClient.on("notification", (msg) => {
		console.log(
			"Database change detected:",
			msg.payload
		);

		broadcast(msg.payload);
	});

	dbClient.on("error", (err) => {
		console.error(
			"PostgreSQL listener error:",
			err
		);
	});
});

// Get all orders (Initial load)
app.get("/api/orders", async (req, res) => {
    try {
        const result = await dbClient.query("SELECT * FROM orders ORDER BY id ASC");
        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Database error" });
    }
});

// Create Order
app.post("/api/orders", async (req, res) => {
	const { customer_name, product_name, status } = req.body;

	try {
		const result = await dbClient.query(
			`
            INSERT INTO orders
            (customer_name, product_name, status)
            VALUES ($1, $2, $3)
            RETURNING *
            `,
			[ customer_name, product_name, status ]
		);

		res.status(201).json({
			success: true,
			order: result.rows[0],
		});
	} catch (error) {
		console.error(error);

		res.status(500).json({
			error: "Database error",
		});
	}
});

// Update Order
app.patch("/api/orders/:id", async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    try {
        const result = await dbClient.query(
            `
            UPDATE orders
            SET status = $1
            WHERE id = $2
            RETURNING *
            `,
            [status, id]
        );

		if (result.rows.length === 0) {
			return res.status(404).json({
				error: "Order not found",
			});
		}

		res.status(200).json({
			success: true,
			order: result.rows[0],
		});
	} catch (error) {
		console.error(error);

		res.status(500).json({
			error: "Database error",
		});
	}
});

// Delete Order
app.delete("/api/orders/:id", async (req, res) => {
	const { id } = req.params;

	try {
		const result = await dbClient.query(
			`
            DELETE FROM orders
            WHERE id = $1
            RETURNING *
            `,
			[id]
		);

		if (result.rows.length === 0) {
			return res.status(404).json({
				error: "Order not found",
			});
		}

		res.status(200).json({
			success: true,
			deleted: result.rows[0],
		});
	} catch (error) {
		console.error(error);

		res.status(500).json({
			error: "Database error",
		});
	}
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
	console.log(
		`Server running on http://localhost:${PORT}`
	);
});