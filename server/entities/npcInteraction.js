const worldManager = require("../worldManager");

// STORE ACTIVE INTERACTIONS.
const activeInteractions = new Map();


// FIND A VALID INTERACTION TARGET NEAR AN NPC.
function findNearbyTarget(npc, targetId, radius = 1) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (typeof targetId !== "string" || !targetId.trim()) {
		return null;
	}

	if (!Number.isInteger(radius) || radius < 0) {
		return null;
	}

	const worldManager = require("../worldManager");

	const entities = worldManager.getMapEntities(npc.mapId);

	if (!entities) {
		return null;
	}

	return entities.find(entity => {

		if (entity.id !== targetId) {
			return false;
		}

		const distance =
			Math.abs(npc.x - entity.x) +
			Math.abs(npc.y - entity.y);

		return distance <= radius;

	}) || null;
}

// INITIATE AN INTERACTION BETWEEN AN NPC AND AN ENTITY.
function initiateInteraction(npc, target) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!target || target.id === npc.id) {
		return null;
	}

	if (npc.mapId !== target.mapId) {
		return null;
	}

	// CHECK WHETHER THIS NPC IS ALREADY IN A CONVERSATION.
	for (const interaction of activeInteractions.values()) {

		if (
			interaction.npcId === npc.id &&
			interaction.status === "active"
		) {

			// REUSE THE INTERACTION FOR THE SAME PLAYER.
			if (interaction.targetId === target.id) {
				return interaction;
			}

			// THIS NPC IS BUSY WITH ANOTHER PLAYER.
			return null;
		}
	}

	const interaction = {
		id: `interaction:${Date.now()}:${activeInteractions.size}`,
		npcId: npc.id,
		npcName: npc.name,
		targetId: target.id,
		targetName: target.name,
		mapId: npc.mapId,
		x: npc.x,
		y: npc.y,
		startedAt: Date.now(),
		endedAt: null,
		status: "active",
		conversation: {
			messages: [],
			started: false,
			lastMessageAt: Date.now()
		}
	};

	activeInteractions.set(interaction.id, interaction);
	// NOTIFY THE TARGET PLAYER.
	if (
		target.type === "player" &&
		target.data?.connection?.readyState === 1
	) {
		target.data.connection.send(JSON.stringify({
			type: "npc_interaction_started",
			interaction: {
				id: interaction.id,
				npcId: interaction.npcId,
				npcName: interaction.npcName,
				targetId: interaction.targetId,
				targetName: interaction.targetName,
				mapId: interaction.mapId
			}
		}));
	}
	return interaction;
}

// COMPLETE AN ACTIVE INTERACTION.
function completeInteraction(interactionId) {

	if (typeof interactionId !== "string") {
		return false;
	}

	const interaction = activeInteractions.get(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	interaction.status = "completed";
	interaction.endedAt = Date.now();

	return true;
}

// CANCEL AN ACTIVE INTERACTION.
function cancelInteraction(interactionId) {

	if (typeof interactionId !== "string") {
		return false;
	}

	const interaction = activeInteractions.get(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	interaction.status = "cancelled";
	interaction.endedAt = Date.now();

	return true;
}

// GET ONE INTERACTION.
function getInteraction(interactionId) {

	if (typeof interactionId !== "string") {
		return null;
	}

	return activeInteractions.get(interactionId) || null;
}


// CHECK WHETHER AN ACTIVE INTERACTION IS STILL VALID.
function validateInteraction(interactionId, radius = 1) {

	const interaction = activeInteractions.get(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	// FIND BOTH PARTICIPANTS IN THE WORLD.
	const npc = worldManager.getEntity(
		interaction.npcId,
		interaction.mapId
	);

	const target = worldManager.getEntity(
		interaction.targetId,
		interaction.mapId
	);

	// CANCEL IF EITHER PARTICIPANT IS NO LONGER ON THIS MAP.
	if (!npc || !target) {
		cancelInteraction(interactionId);
		return false;
	}

	// CALCULATE THE DISTANCE BETWEEN PARTICIPANTS.
	const distance = Math.abs(npc.x - target.x) +
		Math.abs(npc.y - target.y);

	// CANCEL IF THEY HAVE MOVED TOO FAR APART.
	if (distance > radius) {
		cancelInteraction(interactionId);
		return false;
	}

	return true;
}


// GET ALL INTERACTIONS INVOLVING AN ENTITY.
function getEntityInteractions(entityId) {

	if (typeof entityId !== "string" || !entityId.trim()) {
		return [];
	}

	return Array.from(activeInteractions.values()).filter(interaction => {
		return (
			interaction.npcId === entityId ||
			interaction.targetId === entityId
		);
	});
}


// CANCEL ALL ACTIVE INTERACTIONS INVOLVING AN ENTITY.
function cancelEntityInteractions(entityId) {

	if (typeof entityId !== "string" || !entityId.trim()) {
		return 0;
	}

	let cancelledCount = 0;

	for (const interaction of activeInteractions.values()) {

		if (
			interaction.status === "active" &&
			(interaction.npcId === entityId || interaction.targetId === entityId)
		) {
			if (cancelInteraction(interaction.id)) {
				cancelledCount++;
			}
		}
	}

	return cancelledCount;
}

// ADD A MESSAGE TO AN ACTIVE CONVERSATION.
function addConversationMessage(interactionId, speakerId, speakerName, text) {

	if (
		typeof interactionId !== "string" ||
		typeof speakerId !== "string" ||
		typeof speakerName !== "string" ||
		typeof text !== "string" ||
		!text.trim()
	) {
		return false;
	}

	const interaction = activeInteractions.get(interactionId);

	if (!interaction || interaction.status !== "active") {
		return false;
	}

	const message = {
		speakerId: speakerId,
		speakerName: speakerName,
		text: text.trim(),
		timestamp: Date.now()
	};

	interaction.conversation.messages.push(message);
	interaction.conversation.started = true;

	// ONLY PLAYER MESSAGES RESET THE INACTIVITY TIMER.
	if (speakerId === interaction.targetId) {
		interaction.conversation.lastMessageAt = message.timestamp;
	}

	return message;
}

module.exports = {
	initiateInteraction,
	findNearbyTarget,
	completeInteraction,
	cancelInteraction,
	getInteraction,
	getEntityInteractions,
	cancelEntityInteractions,
	validateInteraction,
	addConversationMessage
};
