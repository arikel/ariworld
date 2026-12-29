
const WebSocket = require("ws");
const db = require("./database");

const username = process.env.TEST_USERNAME;
const password = process.env.TEST_PASSWORD;
const characterId = 4;

if (!username || !password) {
    console.error("Username or password not supplied.");
    process.exit(1);
}

const ws = new WebSocket("ws://localhost:3000");

function waitForMessage(expectedType) {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error(`Timed out waiting for ${expectedType}`));
        }, 5000);

        function handler(data) {
            const message = JSON.parse(data.toString());

            if (
                message.type === expectedType ||
                message.type === "login_error"
            ) {
                clearTimeout(timeout);
                ws.off("message", handler);
                resolve(message);
            }
        }

        ws.on("message", handler);
    });
}

async function runTest() {
    try {
        await waitForMessage("welcome");
        console.log("Connected to game server.");

        const loginPromise = waitForMessage("login_success");

        ws.send(JSON.stringify({
            type: "login",
            username,
            password
        }));

        const login = await loginPromise;

        if (login.type === "login_error") {
            throw new Error("Login rejected: " + login.message);
        }

        console.log("Logged in as:", login.username);

        const deletePromise =
            waitForMessage("admin_delete_character_result");

        ws.send(JSON.stringify({
            type: "admin_delete_character",
            characterId
        }));

        const result = await deletePromise;

        console.log("ADMIN DELETE RESULT:", result);

        if (!result.success) {
            throw new Error("Administrator deletion failed.");
        }

        const remaining = db.prepare(
            "SELECT id, account_id, name FROM characters WHERE id = ?"
        ).get(characterId);

        if (remaining) {
            throw new Error("Character still exists in the database.");
        }

        console.log("DATABASE CHECK: Character no longer exists.");
        console.log("ADMINISTRATOR DELETION TEST PASSED.");

    } catch (error) {
        console.error("TEST FAILED:", error.message);
    } finally {
        ws.close();
    }
}

ws.on("open", runTest);

ws.on("error", error => {
    console.error("WebSocket error:", error.message);
});
