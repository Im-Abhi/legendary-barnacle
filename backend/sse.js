let clients = [];

function addClient(req, res) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    clients.push(res);

    console.log(
        `Client connected. Total active clients: ${clients.length}`
    );

    const heartbeat = setInterval(() => {
        res.write(": heartbeat\n\n");
    }, 30000);

    res.write(
        `data: ${JSON.stringify({
            message: "Connected to real-time order stream",
        })}\n\n`
    );

    req.on("close", () => {
        clearInterval(heartbeat);

        clients = clients.filter(
            (client) => client !== res
        );

        console.log(
            `Client disconnected. Total active clients: ${clients.length}`
        );
    });
}

function broadcast(data) {
    clients.forEach((client) => {
        try {
            client.write(`data: ${data}\n\n`);
        } catch (err) {
            console.error("Broadcast error:", err);
        }
    });
}

module.exports = {
    addClient,
    broadcast,
};