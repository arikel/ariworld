
const WebSocket = require("ws");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

let playerA;
let playerB;

let selectedA = false;
let selectedB = false;
let testStarted = false;
let moveStage = 0;
let finished = false;

function send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
    }
}

function finish(success, message) {
    if (finished) return;
    finished = true;

    console.log("\n" + message);
    console.log(success ?
        "MULTIPLAYER TEST PASSED" :
        "MULTIPLAYER TEST FAILED"
    );

    if (playerA) playerA.close();
    if (playerB) playerB.close();

    rl.close();
}

function startMovementTest() {
    if (selectedA && selectedB && !testStarted) {
        testStarted = true;

        console.log("\nBoth characters selected.");
        console.log("Player A moving bobo2 right...");

        send(playerA, {
            type: "player_move",
            dx: 1,
            dy: 0
        });
    }
}

function handleMessage(player, data) {
    const message = JSON.parse(data.toString());

    console.log("\nSERVER:", message.type);

    if (message.type === "welcome") return;

    if (message.type === "login_success") {
        console.log("Logged in:", message.username);

        send(player, {
            type: "character_select",
            characterId: player === playerA ? 6 : 8
        });
    }

    else if (message.type === "login_error") {
        finish(false, "Login failed: " + message.message);
    }

    else if (message.type === "character_select_result") {
        if (!message.success) {
            finish(false, "Selection failed: " + message.message);
            return;
        }

        if (player === playerA) {
            selectedA = true;
            console.log("Player A selected:", message.character.name);
        } else {
            selectedB = true;
            console.log("Player B selected:", message.character.name);

            const seesBobo2 = message.otherCharacters.some(
                character => character.id === 6
            );

            if (!seesBobo2) {
                finish(false, "Player B did not see bobo2.");
                return;
            }

            console.log("Player B can see bobo2.");
        }

        startMovementTest();
    }

    else if (message.type === "player_joined" && player === playerA) {
        console.log("Player A received player_joined:", message.name);
    }

    else if (message.type === "player_move_result" && player === playerA) {
        if (!message.success) {
            finish(false, "Movement failed: " + message.message);
            return;
        }

        console.log("Player A position:", message.x, message.y);

        if (moveStage === 0 && message.x === 9 && message.y === 5) {
            moveStage = 1;
            console.log("Waiting for movement notification...");
        }
        else if (moveStage === 2 && message.x === 8 && message.y === 5) {
            moveStage = 3;
            console.log("Waiting for return movement notification...");
        }
        else {
            finish(false, "Unexpected movement result.");
        }
    }

    else if (message.type === "player_moved" && player === playerB) {
        console.log("Player B received movement:",
            message.name, message.x, message.y);

        if (moveStage === 1 && message.characterId === 6 &&
            message.x === 9 && message.y === 5) {

            moveStage = 2;
            console.log("Moving bobo2 back...");

            send(playerA, {
                type: "player_move",
                dx: -1,
                dy: 0
            });
        }
        else if (moveStage === 3 && message.characterId === 6 &&
            message.x === 8 && message.y === 5) {

            moveStage = 4;
            console.log("Return movement confirmed.");
            console.log("Disconnecting Player A...");

            playerA.close();
        }
        else {
            finish(false, "Unexpected movement notification.");
        }
    }

    else if (message.type === "player_left" && player === playerB) {
        console.log("Player B received player_left:", message.name);

        if (message.characterId === 6 && moveStage === 4) {
            finish(true, "Both players synchronized correctly.");
        }
    }
}

function connectPlayers(username, password) {

    playerA = new WebSocket("ws://localhost:3000");
    playerB = new WebSocket("ws://localhost:3000");

    for (const [player, label] of [
        [playerA, "Player A"],
        [playerB, "Player B"]
    ]) {

        player.on("open", () => {
            console.log(label + " connected.");

            send(player, {
                type: "login",
                username,
                password
            });
        });

        player.on("message", data => handleMessage(player, data));

        player.on("error", error => {
            finish(false, label + " error: " + error.message);
        });
    }

    playerA.on("close", () => console.log("Player A disconnected."));
    playerB.on("close", () => console.log("Player B disconnected."));
}

// Ask for credentials BEFORE opening connections.
rl.question("Username: ", username => {
    rl.question("Password: ", password => {
        rl.close();
        console.log("\nConnecting both players...");
        connectPlayers(username, password);
    });
});
