const entityMessageManager = require("../world/entityMessageManager");

// SEND A MESSAGE FROM ONE NPC TO ANOTHER.
function sendNPCMessage(sender, recipient, type, data = {}, priority = 1) {

	// VALIDATE THE SENDER.
	if (!sender || sender.type !== "npc" || typeof sender.id !== "string") {
		return false;
	}

	// VALIDATE THE RECIPIENT.
	if (!recipient || recipient.type !== "npc" || typeof recipient.id !== "string") {
		return false;
	}

	// PREVENT AN NPC FROM MESSAGING ITSELF.
	if (sender.id === recipient.id) {
		return false;
	}

	// REQUIRE BOTH NPCS TO BE ON THE SAME MAP.
	if (sender.mapId !== recipient.mapId) {
		return false;
	}

	// VALIDATE THE MESSAGE TYPE.
	if (typeof type !== "string" || !type.trim()) {
		return false;
	}

	// VALIDATE MESSAGE DATA.
	if (!data || typeof data !== "object" || Array.isArray(data)) {
		return false;
	}

	// VALIDATE MESSAGE PRIORITY.
	if (
		typeof priority !== "number" ||
		!Number.isFinite(priority) ||
		priority < 1 ||
		priority > 10
	) {
		return false;
	}

	// SEND THE MESSAGE THROUGH THE EXISTING DELIVERY SYSTEM.
	return entityMessageManager.sendMessage({
		senderId: sender.id,
		recipientId: recipient.id,
		type,
		data,
		priority
	});
}

module.exports = {
	sendNPCMessage
};
