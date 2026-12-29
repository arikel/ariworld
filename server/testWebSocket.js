const WebSocket = require("ws");

const ws = new WebSocket("ws://localhost:3000");

let username;

ws.on("open", () => {

    console.log("Connected to game server!");

    username = "ws_" + Date.now();

    // REGISTER
    ws.send(JSON.stringify({
        type: "register",
        username: username,
        password: "socketpass123",
        email: "socket@example.com"
    }));

});

ws.on("message", (data) => {

    const response = JSON.parse(data.toString());

    console.log("Server:", response);

    // Registration succeeded: try login
    if (response.type === "register_success") {

        ws.send(JSON.stringify({
            type: "login",
            username: username,
            password: "socketpass123"
        }));

    }

    // Login succeeded: we're done
    else if (response.type === "login_success") {

        console.log("WEBSOCKET AUTHENTICATION SUCCESSFUL!");

        ws.close();

    }

    else if (
        response.type === "register_error" ||
        response.type === "login_error" ||
        response.type === "error"
    ) {
        console.log("Test failed!");
        ws.close();
    }

});

ws.on("error", (err) => {
    console.error("Connection error:", err.message);
});

ws.on("close", () => {
    console.log("Connection closed.");
});
