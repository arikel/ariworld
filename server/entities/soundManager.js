// ARIWORLD SOUND MANAGER

// UNIQUE SOUND EVENT ID COUNTER.
let nextSoundId = 1;

// CREATE A SOUND EVENT.
function createSound(data) {

	if (!data || typeof data !== "object") {
		return null;
	}

	if (
		typeof data.type !== "string" ||
		!data.type.trim() ||
		typeof data.mapId !== "string" ||
		!Number.isInteger(data.x) ||
		!Number.isInteger(data.y) ||
		!Number.isFinite(data.intensity) ||
		data.intensity <= 0
	) {
		return null;
	}

	return {
		id: `sound:${nextSoundId++}`,
		type: data.type,
		mapId: data.mapId,
		x: data.x,
		y: data.y,
		intensity: data.intensity,
		sourceId: data.sourceId || null,
		createdAt: Date.now()
	};
}

// CHECK WHETHER AN NPC CAN HEAR A SOUND.
function canHearSound(npc, sound) {

	if (!npc || npc.type !== "npc" || !sound) {
		return false;
	}

	if (npc.mapId !== sound.mapId) {
		return false;
	}

	const hearingRange = npc.data.senses?.hearing ?? 0;

	if (!Number.isFinite(hearingRange) || hearingRange <= 0) {
		return false;
	}

	const effectiveRange = Math.min(
		hearingRange,
		sound.intensity
	);

	const distance =
		Math.abs(npc.x - sound.x) +
		Math.abs(npc.y - sound.y);

	return distance <= effectiveRange;
}

// DISPATCH A SOUND EVENT TO NEARBY NPCS.
function emitSound(data) {

	const sound = createSound(data);

	if (!sound) {
		return false;
	}

	const worldManager = require("../worldManager");
	const npcManager = require("./npcManager");

	const entities = worldManager.getMapEntities(sound.mapId);

	let listeners = 0;

	for (const entity of entities) {

		if (!canHearSound(entity, sound)) {
			continue;
		}

		const brain = npcManager.getBrain(entity.id);

		if (!brain || !brain.awareness) {
			continue;
		}

		// REMEMBER THE SOUND WITHOUT REVEALING ITS SOURCE.
		brain.awareness.heardSounds.set(sound.id, {
			id: sound.id,
			type: sound.type,
			mapId: sound.mapId,
			x: sound.x,
			y: sound.y,
			intensity: sound.intensity,
			sourceId: null,
			heardAt: Date.now()
		});

		// LET THE NPC INTERPRET AND REACT TO THE SOUND.
		npcManager.handleNPCSound(entity, sound);

		listeners++;
	}

	return listeners;
}

module.exports = {
	createSound,
	canHearSound,
	emitSound
};
