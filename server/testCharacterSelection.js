
const WebSocket = require("ws");

const password = process.env.BOBO_PASSWORD;

if (!password) {
    console.error("BOBO_PASSWORD was not provided.");
    process.exit(1);
}

const ws = new WebSocket("ws://localhost:3000");

let testStep = 0;

ws.on("open", () => {
    console.log("Connected to server.");

    ws.send(JSON.stringify({
        type: "login",
        username: "bobo",
        password: password
    }));
});

ws.on("message", (data) => {
    const response = JSON.parse(data.toString());

    console.log("Server response:", response);

    if (response.type === "welcome") {
        return;
    }

    if (response.type === "login_success") {

        console.log("LOGIN: PASS");

        ws.send(JSON.stringify({
            type: "character_select",
            characterId: 6
        }));

        return;
    }

    if (response.type === "login_error") {
        console.error("LOGIN: FAIL");
        ws.close();
        return;
    }

    if (response.type === "character_select_result") {

        if (testStep === 0) {

            if (
                response.success &&
                response.character.id === 6 &&
                response.character.name === "bobo2"
            ) {
                console.log("OWN CHARACTER SELECTION: PASS");
            } else {
                console.error("OWN CHARACTER SELECTION: FAIL");
            }

            testStep = 1;

            ws.send(JSON.stringify({
                type: "character_select",
                characterId: 999999
            }));

            return;
        }

        if (testStep === 1) {

            if (!response.success) {
                console.log("INVALID CHARACTER REJECTION: PASS");
            } else {
                console.error("INVALID CHARACTER REJECTION: FAIL");
            }

            ws.close();
        }
    }
});

ws.on("error", (error) => {
    console.error("WebSocket error:", error.message);
});

ws.on("close", () => {
    console.log("Test connection closed.");
});
