

const npcEncounterMemory = require("./npcEncounterMemory");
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
	const npc = worldManager.getEntity(npcId, mapId);

	if (!npc || npc.type !== "npc") {
		return false;
	}

	if (!brain || !brain.awareness) {
		return false;
	}

	// REMEMBER WHICH ENTITIES WERE VISIBLE BEFORE THIS UPDATE.
	const previouslyVisibleIds = new Set();

	for (const [entityId, memory] of brain.awareness.knownEntities) {
		if (memory.visible) {
			previouslyVisibleIds.add(entityId);
		}
	}

	// DETECT ENTITIES CURRENTLY WITHIN SIGHT.
	const visibleEntities = detectNearbyEntities(npcId, mapId);
	
	if (npcId === "npc:2" || npcId === "npc:4") {
		
		/*
		console.log("[NPC AWARENESS DEBUG]", {
			npcId,
			mapId,
			npcPosition: { x: npc.x, y: npc.y },
			visibleEntities: visibleEntities.map(entity => ({
				id: entity.id,
				type: entity.type,
				x: entity.x,
				y: entity.y
			})),
			pendingSightings: [...brain.awareness.pendingSightings.keys()],
			reactedEntities: [...brain.awareness.reactedEntities]
		});
		*/
	}
	
	// IDENTIFY ENTITIES CURRENTLY VISIBLE.
	const visibleIds = new Set(
		visibleEntities.map(entity => entity.id)
	);

	// UPDATE VISIBILITY OF PREVIOUSLY KNOWN ENTITIES.
	for (const [entityId, memory] of brain.awareness.knownEntities) {
		memory.visible = visibleIds.has(entityId);
	}

	// UPDATE AWARENESS AND RECORD NEW ENCOUNTERS.
	for (const entity of visibleEntities) {

		const isNewEncounter =
			!previouslyVisibleIds.has(entity.id);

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

		if (isNewEncounter) {
			npcEncounterMemory.recordEncounter(npc, entity);
		}
	}

	return true;
}

// GET ENTITIES THAT THIS NPC HAS NOT REACTED TO YET.
function getUnreactedVisibleEntities(npcId) {

	const brain = require("./npcManager").getBrain(npcId);

	if (!brain || !brain.awareness || !brain.awareness.reactedEntities) {
		return [];
	}

	const unreactedEntities = [];

	for (const [entityId, memory] of brain.awareness.knownEntities) {

		if (
			memory.visible &&
			!brain.awareness.reactedEntities.has(entityId)
		) {
			unreactedEntities.push(memory);
		}
	}

	return unreactedEntities;
}


// FORGET A DISCONNECTED ENTITY'S CURRENT PRESENCE.
function forgetEntity(entityId) {

	const npcManager = require("./npcManager");

	for (const npcId of npcManager.getNPCIds()) {

		const brain = npcManager.getBrain(npcId);

		if (!brain || !brain.awareness) {
			continue;
		}

		// REMOVE CURRENT AWARENESS.
		brain.awareness.knownEntities.delete(entityId);

		// ALLOW THE NPC TO REACT WHEN THE ENTITY RETURNS.
		brain.awareness.reactedEntities?.delete(entityId);
	}
}


module.exports = {
	getDistance,
	detectNearbyEntities,
	updateAwareness,
	getUnreactedVisibleEntities
};

