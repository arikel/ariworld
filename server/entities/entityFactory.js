// CREATE A COMMON ARIWORLD ENTITY

function createEntity(data) {

    if (!data || typeof data !== "object") {
        throw new Error("Invalid entity data.");
    }

    	// VALIDATE REQUIRED ENTITY PROPERTIES.
	if (
		!data.id ||
		typeof data.type !== "string" ||
		!data.type.trim() ||
		typeof data.mapId !== "string" ||
		!data.mapId.trim() ||
		typeof data.name !== "string" ||
		!data.name.trim()
	) {
		throw new Error("Entity is missing required properties.");
	}

    if (!Number.isInteger(data.x) || !Number.isInteger(data.y)) {
        throw new Error("Entity position must use integer coordinates.");
    }

    return {
        id: String(data.id),
        type: data.type,
        name: data.name,
        spriteId: data.spriteId || "player",

        mapId: data.mapId,

        x: data.x,
        y: data.y,

        movement: {
            moving: false,
            direction: "down"
        },

        data: data.data || {}
    };
}


// CREATE A PLAYER ENTITY

function createPlayerEntity(character, connection) {

    if (!character || !connection) {
        throw new Error("Invalid player entity data.");
    }

    return createEntity({
        id: `player:${character.id}`,
        type: "player",
		name: character.name,
		spriteId: "player",

        mapId: character.map_id,

        x: character.x,
        y: character.y,

        data: {
            accountId: character.account_id,
            characterId: character.id,
            connection: connection
        }
    });
}

// PREPARE AN ENTITY FOR CLIENT TRANSMISSION
function toClientEntity(entity) {

    if (!entity) {
        return null;
    }

    return {
        id: entity.id,
        type: entity.type,
		name: entity.name,
		spriteId: entity.spriteId || "player",
        mapId: entity.mapId,
        x: entity.x,
        y: entity.y,
        movement: { ...entity.movement }
    };
}

module.exports = {
    createEntity,
    createPlayerEntity,
    toClientEntity
};


