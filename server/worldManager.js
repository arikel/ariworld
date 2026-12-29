
const mapManager = require("./maps/mapManager");
const entityFactory = require("./entities/entityFactory");
const worldEntities = require("./entities/worldEntities");

// All maps currently loaded into the world.
let maps = new Map();

// LOAD THE WORLD
function initialize() {

    // Build the new world separately.
    const newMaps = new Map();

    const mapIds = mapManager.getMapIds();

    // Load every available map.
    for (const mapId of mapIds) {

        const map = mapManager.getMap(mapId);

        newMaps.set(mapId, {
            id: mapId,
            definition: map,

            // Runtime state, independent of the map JSON.
            players: new Set(),
            entities: new Map(),

            lastUpdated: Date.now()
        });
    }

    // Verify that all map transitions lead to valid destinations.
    for (const [mapId, mapState] of newMaps) {

        for (const transition of mapState.definition.transitions || []) {

            const destination = newMaps.get(transition.targetMap);

            if (!destination) {
                throw new Error(
                    `Map "${mapId}" has a transition to unknown map "${transition.targetMap}".`
                );
            }

            const targetMap = destination.definition;

            if (
                transition.targetX >= targetMap.width ||
                transition.targetY >= targetMap.height
            ) {
                throw new Error(
                    `Map "${mapId}" has an invalid transition destination in "${transition.targetMap}".`
                );
            }

            const tileId = targetMap.tiles[transition.targetY][transition.targetX];
            const tileType = targetMap.tileTypes[String(tileId)];

            if (!tileType || !tileType.walkable) {
                throw new Error(
                    `Map "${mapId}" has a transition to a blocked tile in "${transition.targetMap}".`
                );
            }
        }
    }
	
	// LOAD STATIC WORLD ENTITIES
	for (const definition of worldEntities) {

		const entity = entityFactory.createEntity(definition);

		const mapState = newMaps.get(entity.mapId);

		if (!mapState) {
			throw new Error(
				`Entity "${entity.id}" references unknown map "${entity.mapId}".`
			);
		}

		if (mapState.entities.has(entity.id)) {
			throw new Error(
				`Duplicate entity ID "${entity.id}".`
			);
		}

		mapState.entities.set(entity.id, entity);
	}

	// Activate the new world only after successful validation.
	maps = newMaps;
    console.log(`World initialized: ${maps.size} maps loaded.`);

    return maps.size;
}

// ADD A PLAYER TO A MAP
function addPlayer(mapId, playerConnection) {

    const mapState = maps.get(mapId);

    if (!mapState || !playerConnection) {
        return false;
    }

    if (mapState.players.has(playerConnection)) {
		return false;
	}

	mapState.players.add(playerConnection);
    
	console.log(
		`Player added to ${mapId}. Players on map: ${mapState.players.size}`
	);
    return true;
}

// REMOVE A PLAYER FROM A MAP
function removePlayer(mapId, playerConnection) {

    const mapState = maps.get(mapId);

    if (!mapState || !playerConnection) {
        return false;
    }

    //return mapState.players.delete(playerConnection);
    const removed = mapState.players.delete(playerConnection);

	if (removed) {
		console.log(
			`Player removed from ${mapId}. Players on map: ${mapState.players.size}`
		);
	}

	return removed;
}

// GET A MAP DEFINITION
function getMap(mapId) {

    const mapState = maps.get(mapId);

    return mapState ? mapState.definition : null;
}

// GET A MAP'S RUNTIME STATE
function getMapState(mapId) {
    return maps.get(mapId) || null;
}

// ADD AN ENTITY TO A MAP
function addEntity(entity) {

    if (!entity || !entity.id || !entity.mapId) {
        return false;
    }

    const mapState = maps.get(entity.mapId);

    if (!mapState) {
        return false;
    }

    if (mapState.entities.has(entity.id)) {
        return false;
    }

    mapState.entities.set(entity.id, entity);

    console.log(
        `Entity ${entity.id} added to ${entity.mapId}. Entities on map: ${mapState.entities.size}`
    );

    return true;
}

// REMOVE AN ENTITY FROM A MAP
function removeEntity(entityId, mapId) {

    const mapState = maps.get(mapId);

    if (!mapState) {
        return false;
    }

    const removed = mapState.entities.delete(entityId);

    if (removed) {
        console.log(
            `Entity ${entityId} removed from ${mapId}. Entities on map: ${mapState.entities.size}`
        );
    }

    return removed;
}

// UPDATE AN ENTITY
function updateEntity(entityId, mapId, updates) {

    const mapState = maps.get(mapId);

    if (!mapState || !updates || typeof updates !== "object" || Array.isArray(updates)) {
        return false;
    }

    const entity = mapState.entities.get(entityId);

    if (!entity) {
        return false;
    }

    // Only allow approved properties.
    const allowedProperties = ["x", "y", "movement"];

    if (Object.keys(updates).some(key => !allowedProperties.includes(key))) {
        return false;
    }

    let newX = entity.x;
    let newY = entity.y;

    // Validate position updates.
    if ("x" in updates || "y" in updates) {

        if ("x" in updates) newX = updates.x;
        if ("y" in updates) newY = updates.y;

        if (!Number.isInteger(newX) || !Number.isInteger(newY)) {
            return false;
        }

        const map = mapState.definition;

        if (
            newX < 0 || newY < 0 ||
            newX >= map.width || newY >= map.height
        ) {
            return false;
        }

        const tileId = map.tiles[newY][newX];
        const tileType = map.tileTypes[String(tileId)];

        if (!tileType || !tileType.walkable) {
            return false;
        }
    }

    // Validate movement-state updates.
    let newMovement = { ...entity.movement };

    if ("movement" in updates) {

        const movement = updates.movement;

        if (!movement || typeof movement !== "object" || Array.isArray(movement)) {
            return false;
        }

        const allowedMovementProperties = ["moving", "direction"];

        if (Object.keys(movement).some(
            key => !allowedMovementProperties.includes(key)
        )) {
            return false;
        }

        if ("moving" in movement) {
            if (typeof movement.moving !== "boolean") {
                return false;
            }

            newMovement.moving = movement.moving;
        }

        if ("direction" in movement) {

            const validDirections = ["up", "down", "left", "right"];

            if (!validDirections.includes(movement.direction)) {
                return false;
            }

            newMovement.direction = movement.direction;
        }
    }

    // Detect whether anything actually changed.
    const changed =
        entity.x !== newX ||
        entity.y !== newY ||
        entity.movement.moving !== newMovement.moving ||
        entity.movement.direction !== newMovement.direction;

    if (!changed) {
        return false;
    }

    // Apply all changes together.
    entity.x = newX;
    entity.y = newY;
    entity.movement = newMovement;

    mapState.lastUpdated = Date.now();

    return true;
}
// UPDATE AN ENTITY'S POSITION
function updateEntityPosition(entityId, mapId, x, y) {

    return updateEntity(entityId, mapId, {
        x,
        y
    });
}
// GET AN ENTITY
function getEntity(entityId, mapId) {

    const mapState = maps.get(mapId);

    if (!mapState) {
        return null;
    }

    return mapState.entities.get(entityId) || null;
}

// GET ALL ENTITIES ON A MAP
function getMapEntities(mapId) {

    const mapState = maps.get(mapId);

    if (!mapState) {
        return [];
    }

    return Array.from(mapState.entities.values());
}

// GET CLIENT-SAFE ENTITIES FOR A MAP
function getClientMapEntities(mapId) {

    return getMapEntities(mapId).map(entity =>
        entityFactory.toClientEntity(entity)
    );
}

// FIND A PLAYER ENTITY BY CONNECTION
function getPlayerEntity(connection) {

    for (const mapState of maps.values()) {

        for (const entity of mapState.entities.values()) {

            if (
                entity.type === "player" &&
                entity.data.connection === connection
            ) {
                return entity;
            }
        }
    }

    return null;
}


// GET ALL LOADED MAP IDS
function getMapIds() {
    return Array.from(maps.keys());
}

module.exports = {
    initialize,
    getMap,
    getMapState,
    addPlayer,
    removePlayer,
    getMapIds,
    addEntity,
    removeEntity,
    getEntity,
    updateEntity,
    updateEntityPosition,
    getMapEntities,
    getClientMapEntities,
    getPlayerEntity
};
