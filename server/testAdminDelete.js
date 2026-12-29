

const WebSocket = require("ws");

const username = process.env.TEST_USERNAME;
const password = process.env.TEST_PASSWORD;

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

            if (message.type === expectedType) {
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

        const loginPromise = new Promise((resolve, reject) => {

    const timeout = setTimeout(() => {
        reject(new Error("Timed out waiting for login response."));
    }, 5000);

    function handler(data) {
        const message = JSON.parse(data.toString());

        if (
            message.type === "login_success" ||
            message.type === "login_error"
        ) {
            clearTimeout(timeout);
            ws.off("message", handler);
            resolve(message);
        }
    }

    ws.on("message", handler);
});

ws.send(JSON.stringify({
    type: "login",
    username,
    password
}));

const login = await loginPromise;

if (login.type === "login_error") {
    throw new Error("Login rejected: " + login.message);
}

console.log("Login successful:", login.username);

        const characterName = "SocketTest" + Date.now().toString().slice(-6);

        const createPromise = waitForMessage("character_create_result");
        ws.send(JSON.stringify({
            type: "character_create",
            name: characterName
        }));

        const created = await createPromise;
        console.log("CREATE RESULT:", created);

        if (!created.success) {
            throw new Error("Character creation failed.");
        }

        const listPromise = waitForMessage("character_list_result");
        ws.send(JSON.stringify({
            type: "character_list"
        }));

        const listed = await listPromise;
        console.log("LIST RESULT:", listed.characters);

        const found = listed.characters.some(
            character => character.id === created.characterId
        );

        if (!found) {
            throw new Error("New character was not found in the list.");
        }
        
        
		/*
        const deletePromise = waitForMessage("character_delete_result");
        ws.send(JSON.stringify({
            type: "character_delete",
            characterId: created.characterId
        }));

        const deleted = await deletePromise;
        console.log("DELETE RESULT:", deleted);

        if (!deleted.success) {
            throw new Error("Character deletion failed.");
        }
		*/
		
		console.log("CHARACTER CREATED FOR ADMIN TEST.");
		console.log("Character ID:", created.characterId);
		console.log("Character name:", created.name);
		console.log("Leave this character in the database for the admin test.");
        
        
        //console.log("ALL CHARACTER TESTS PASSED.");
        
        console.log("CHARACTER READY FOR ADMIN DELETION TEST.");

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
