// ARIWORLD NPC COMMUNICATION TEST

const npcCommunication = require("./entities/npcCommunication");
const entityMessageManager = require("./world/entityMessageManager");

// TEST NPCS.
const elder = {
	id: "npc:elder",
	type: "npc",
	name: "Village Elder",
	mapId: "start"
};

const guard = {
	id: "npc:guard",
	type: "npc",
	name: "Village Guard",
	mapId: "start"
};

const villager = {
	id: "npc:villager",
	type: "npc",
	name: "Village Villager",
	mapId: "start"
};

let guardReceived = false;
let villagerReceived = false;

// SUBSCRIBE THE RECIPIENTS.
entityMessageManager.subscribe(guard.id, (message) => {
	guardReceived = true;
	console.log("Guard received:", message);
});

entityMessageManager.subscribe(villager.id, (message) => {
	villagerReceived = true;
});

// SEND A REQUEST FOR HELP.
const sent = npcCommunication.sendNPCMessage(
	elder,
	guard,
	"request_help",
	{
		message: "The village needs help!",
		urgency: "high"
	},
	8
);

// CHECK DELIVERY.
if (sent && guardReceived && !villagerReceived) {
	console.log("TEST PASSED: Correct NPC received the message.");
} else {
	console.log("TEST FAILED: Incorrect message delivery.");
}

// PREVENT SELF-MESSAGING.
if (!npcCommunication.sendNPCMessage(elder, elder, "request_help")) {
	console.log("TEST PASSED: Self-messaging rejected.");
}

// PREVENT CROSS-MAP MESSAGING.
const distantGuard = {
	...guard,
	mapId: "whispering_woods"
};

if (!npcCommunication.sendNPCMessage(elder, distantGuard, "request_help")) {
	console.log("TEST PASSED: Cross-map messaging rejected.");
}

// VALIDATE PRIORITY.
if (!npcCommunication.sendNPCMessage(elder, guard, "request_help", {}, 11)) {
	console.log("TEST PASSED: Invalid priority rejected.");
}
