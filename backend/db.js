require("dotenv").config();
const { Client } = require("pg");

const dbClient = new Client({
    user: process.env.DB_USER || "admin",
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "orders_db",
    password: process.env.DB_PASSWORD || "password",
    port: process.env.DB_PORT || 5432,
});

async function connectDB() {
    try {
        await dbClient.connect();

        console.log(
            `Connected to PostgreSQL at ${dbClient.host}:${dbClient.port}`
        );

        return dbClient;
    } catch (err) {
        console.error("Connection Error:", err.stack);
        process.exit(1);
    }
}

module.exports = {
    dbClient,
    connectDB,
};