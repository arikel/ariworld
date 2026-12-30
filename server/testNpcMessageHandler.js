// ARIWORLD NPC MESSAGE HANDLER TEST

const npcMessageHandler = require("./entities/npcMessageHandler");

// TEST NPCS.
const npcs = [
	{
		id: "npc:elder",
		name: "Village Elder",
		type: "npc",
		data: { role: "elder" }
	},
	{
		id: "npc:guard",
		name: "Village Guard",
		type: "npc",
		data: { role: "guard" }
	},
	{
		id: "npc:villager",
		name: "Village Villager",
		type: "npc",
		data: { role: "villager" }
	}
];

// TEST MESSAGES.
const messages = [
	{
		type: "request_help",
		senderId: "player:test",
		data: {
			message: "The village needs help!",
			urgency: "high"
		}
	},
	{
		type: "report_sighting",
		senderId: "npc:guard",
		data: {
			entityName: "Unknown Visitor",
			mapId: "start",
			x: 12,
			y: 6
		}
	}
];

// TEST EACH NPC'S INTERPRETATION.
for (const message of messages) {

	console.log(`\nMESSAGE TYPE: ${message.type}`);

	for (const npc of npcs) {

		const interpretation = npcMessageHandler.handleMessage(
			npc,
			message
		);

		console.log(npc.name, interpretation?.reaction ?? "No interpretation");
	}
}
