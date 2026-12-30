const worldManager = require("../worldManager");

// EXAMINE AN INVESTIGATION LOCATION.
function examineLocation(npc, investigation) {

	if (!npc || npc.type !== "npc") {
		return null;
	}

	if (!investigation) {
		return null;
	}

	const entities = worldManager.getMapEntities(
		investigation.mapId
	);

	if (!entities) {
		return null;
	}

	// FIND OTHER ENTITIES AT THE INVESTIGATION LOCATION.
	const discoveredEntities = entities.filter(entity => {

		if (entity.id === npc.id) {
			return false;
		}

		return (
			entity.x === investigation.x &&
			entity.y === investigation.y
		);
	});

	return {
		mapId: investigation.mapId,
		x: investigation.x,
		y: investigation.y,
		discoveredEntities: discoveredEntities.map(entity => ({
			id: entity.id,
			name: entity.name,
			type: entity.type
		})),
		examinedAt: Date.now()
	};
}

module.exports = {
	examineLocation
};
