
const worldManager = require("../worldManager");

// CALCULATE DISTANCE BETWEEN TWO ENTITIES
function getDistance(first, second) {

	return Math.abs(first.x - second.x) +
		Math.abs(first.y - second.y);
}

// FIND ENTITIES VISIBLE TO ONE NPC
function detectNearbyEntities(npcId, mapId) {

	const npc = worldManager.getEntity(npcId, mapId);

	if (!npc || npc.type !== "npc") {
		return [];
	}

	const sightRadius = npc.data.senses?.sight ?? 0;

	if (!Number.isFinite(sightRadius) || sightRadius <= 0) {
		return [];
	}

	const entities = worldManager.getMapEntities(mapId);

	return entities.filter(entity => {

		if (entity.id === npcId) {
			return false;
		}

		return getDistance(npc, entity) <= sightRadius;
	});
}


// UPDATE AN NPC'S AWARENESS MEMORY
function updateAwareness(npcId, mapId) {

	const brain = require("./npcManager").getBrain(npcId);

	if (!brain || !brain.awareness) {
		return false;
	}

	// MARK PREVIOUSLY KNOWN ENTITIES AS NOT CURRENTLY VISIBLE.
	for (const memory of brain.awareness.knownEntities.values()) {
		memory.visible = false;
	}

	// DETECT ENTITIES CURRENTLY WITHIN SIGHT.
	const visibleEntities = detectNearbyEntities(npcId, mapId);

	for (const entity of visibleEntities) {

		brain.awareness.knownEntities.set(entity.id, {
			id: entity.id,
			name: entity.name,
			type: entity.type,
			mapId: entity.mapId,
			x: entity.x,
			y: entity.y,
			lastSeenAt: Date.now(),
			visible: true
		});
	}

	return true;
}

module.exports = {
	getDistance,
	detectNearbyEntities,
	updateAwareness
};

