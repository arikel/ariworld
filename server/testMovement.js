
const WebSocket = require("ws");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ws = new WebSocket("ws://localhost:3000");

let moveCount = 0;

function send(data) {
    ws.send(JSON.stringify(data));
}

ws.on("open", () => {
    console.log("Connected to Ariworld.");

    rl.question("Username: ", (username) => {
        rl.question("Password: ", (password) => {
            send({
                type: "login",
                username,
                password
            });
        });
    });
});

ws.on("message", (data) => {
    const message = JSON.parse(data.toString());

    console.log("\nSERVER:", message.type);

    if (message.type === "login_success") {
        console.log("Login successful. Selecting bobo2...");

        send({
            type: "character_select",
            characterId: 6
        });
    }

    else if (message.type === "login_error") {
        console.log("Login failed:", message.message);
        ws.close();
        rl.close();
    }

    else if (message.type === "character_select_result") {
        if (!message.success) {
            console.log("Selection failed:", message.message);
            ws.close();
            rl.close();
            return;
        }

        console.log(
            "Selected:", message.character.name,
            "at", message.character.x, message.character.y
        );

        console.log("Moving right...");
        send({
            type: "player_move",
            dx: 1,
            dy: 0
        });
    }

    else if (message.type === "player_move_result") {
        if (!message.success) {
            console.log("Movement failed:", message.message);
            ws.close();
            rl.close();
            return;
        }

        moveCount++;

        console.log("New position:", message.x, message.y);

        if (moveCount === 1) {
            console.log("Moving back left...");
            send({
                type: "player_move",
                dx: -1,
                dy: 0
            });
        }
        else {
            console.log("Movement test completed.");
            console.log("Final position should be 8, 5.");
            ws.close();
            rl.close();
        }
    }
});

ws.on("error", (error) => {
    console.error("WebSocket error:", error.message);
    rl.close();
});

ws.on("close", () => {
    console.log("\nDisconnected from Ariworld.");
    rl.close();
});
