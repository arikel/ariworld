// ARIWORLD ENTITY MESSAGE TEST

const entityMessageManager = require("./world/entityMessageManager");

// TEST ENTITIES.
const elderId = "npc:elder";
const guardId = "npc:guard";

// SUBSCRIBE THE GUARD TO INCOMING MESSAGES.
entityMessageManager.subscribe(guardId, (message) => {

    console.log("\nGUARD RECEIVED MESSAGE:");

    console.log("Message ID:", message.id);
	// TEST MESSAGE HISTORY.
	console.log("\nALL MESSAGE HISTORY:");
	console.log(entityMessageManager.getHistory());

	// TEST FILTERING BY SENDER.
	console.log("\nMESSAGES FROM THE ELDER:");
	console.log(
		entityMessageManager.getHistory({
			senderId: elderId
		})
	);

	// TEST FILTERING BY RECIPIENT.
	console.log("\nMESSAGES FOR THE GUARD:");
	console.log(
		entityMessageManager.getHistory({
			recipientId: guardId
		})
	);

	// TEST FILTERING BY MESSAGE TYPE.
	console.log("\nREQUEST HELP MESSAGES:");
	console.log(
		entityMessageManager.getHistory({
			type: "request_help"
		})
	);

	// TEST EMPTY RESULTS.
	console.log("\nMESSAGES FROM UNKNOWN ENTITY:");
	console.log(
		entityMessageManager.getHistory({
			senderId: "npc:unknown"
		})
	);
    console.log("From:", message.senderId);
    console.log("Type:", message.type);
    console.log("Data:", message.data);

});

// SEND A MESSAGE FROM THE ELDER TO THE GUARD.
console.log("Elder is sending a message...\n");

const message = entityMessageManager.sendMessage({

    senderId: elderId,
    recipientId: guardId,
    type: "request_help",

    data: {
        message: "The village is under attack!",
        urgency: "high"
    }

});

console.log("\nSENT MESSAGE ID:", message.id);
