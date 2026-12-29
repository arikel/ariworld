
const WebSocket = require("ws");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ws = new WebSocket("ws://localhost:3000");

let loginSuccessful = false;
let characterSelected = false;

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

    if (message.type === "welcome") {
        return;
    }

    if (message.type === "login_success") {
        loginSuccessful = true;
        console.log("Logged in as:", message.username);
        console.log("Account ID:", message.accountId);

        if (message.accountId !== 6) {
            console.log("WARNING: This is not account 6.");
        }

        send({ type: "character_list" });
    }

    else if (message.type === "login_error") {
        console.log("Login failed:", message.message);
        ws.close();
        rl.close();
    }

    else if (message.type === "character_list_result") {
        console.log("\nYOUR CHARACTERS:");
        console.table(message.characters);

        const bobo2 = message.characters.find(
            character => character.id === 6
        );

        if (!bobo2) {
            console.log("Character bobo2 (ID 6) was not found.");
            ws.close();
            rl.close();
            return;
        }

        console.log("\nSelecting bobo2...");
        send({
            type: "character_select",
            characterId: 6
        });
    }

    else if (message.type === "character_select_result") {
        if (!message.success) {
            console.log("Selection failed:", message.message);
            ws.close();
            rl.close();
            return;
        }

        characterSelected = true;

        console.log("\nCHARACTER SELECTED:");
        console.log("Name:", message.character.name);
        console.log("Map:", message.character.map_id);
        console.log("Position:", message.character.x, message.character.y);
        console.log("Map dimensions:", message.map.width, message.map.height);
        console.log("Other players:", message.otherCharacters.length);

        console.log("\nSelection test successful.");

        ws.close();
        rl.close();
    }

    else if (message.type === "character_error") {
        console.log("Character error:", message.message);
        ws.close();
        rl.close();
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
