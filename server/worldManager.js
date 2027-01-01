
const mapManager = require("./maps/mapManager");
const entityFactory = require("./entities/entityFactory");
const worldEntities = require("./entities/worldEntities");

// All maps currently loaded into the world.
let maps = new Map();

// All entities currently registered in the world.
let entities = new Map();

// VALIDATE A WORLD POSITION.
function isValidWorldPosition(position, worldMaps) {

	if (
		!position ||
		typeof position !== "object" ||
		Array.isArray(position)
	) {
		return false;
	}

	if (
		typeof position.mapId !== "string" ||
		!position.mapId.trim() ||
		!Number.isInteger(position.x) ||
		!Number.isInteger(position.y)
	) {
		return false;
	}

	const mapState = worldMaps.get(position.mapId);

	if (!mapState) {
		return false;
	}

	const map = mapState.definition;

	if (
		position.x < 0 ||
		position.y < 0 ||
		position.x >= map.width ||
		position.y >= map.height
	) {
		return false;
	}

	const tileId = map.tiles[position.y][position.x];
	const tileType = map.tileTypes[String(tileId)];

	return Boolean(tileType && tileType.walkable);
}


// LOAD THE WORLD
function initialize() {

	// Build the new world separately.
	const newMaps = new Map();
	const newEntities = new Map();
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

			if (
				!transition ||
				typeof transition !== "object" ||
				Array.isArray(transition)
			) {
				throw new Error(
					`Map "${mapId}" contains an invalid transition definition.`
				);
			}

			const destination = newMaps.get(transition.targetMap);

			if (!destination) {
				throw new Error(
					`Map "${mapId}" has a transition to unknown map "${transition.targetMap}".`
				);
			}

			const targetMap = destination.definition;

			if (
				!Number.isInteger(transition.targetX) ||
				!Number.isInteger(transition.targetY) ||
				transition.targetX < 0 ||
				transition.targetY < 0 ||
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

		// VALIDATE ENTITY STARTING POSITION.
		const map = mapState.definition;

		if (
			!Number.isInteger(entity.x) ||
			!Number.isInteger(entity.y) ||
			entity.x < 0 ||
			entity.y < 0 ||
			entity.x >= map.width ||
			entity.y >= map.height
		) {
			throw new Error(
				`Entity "${entity.id}" has an invalid starting position on map "${entity.mapId}".`
			);
		}

		// ENSURE THE ENTITY STARTS ON A WALKABLE TILE.
		const tileId = map.tiles[entity.y][entity.x];
		const tileType = map.tileTypes[String(tileId)];

		if (!tileType || !tileType.walkable) {
			throw new Error(
				`Entity "${entity.id}" starts on a blocked tile on map "${entity.mapId}".`
			);
		}
		
		// VALIDATE ENTITY DESTINATIONS.
		if (
			entity.data &&
			typeof entity.data === "object" &&
			!Array.isArray(entity.data)
		) {
	
			for (const [key, value] of Object.entries(entity.data)) {

				if (
					value &&
					typeof value === "object" &&
					!Array.isArray(value) &&
					"mapId" in value &&
					"x" in value &&
					"y" in value &&
					!isValidWorldPosition(value, newMaps)
				) {
					throw new Error(
						`Entity "${entity.id}" has an invalid "${key}" destination.`
					);
				}
			}
		}

		// ENSURE ENTITY IDS ARE GLOBALLY UNIQUE.
		if (newEntities.has(entity.id)) {
			throw new Error(
				`Duplicate entity ID "${entity.id}".`
			);
		}

		mapState.entities.set(entity.id, entity);
		newEntities.set(entity.id, entity);
	}

	// ACTIVATE THE NEW WORLD AFTER SUCCESSFUL VALIDATION.
	maps = newMaps;
	entities = newEntities;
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

	if (
		!entity ||
		typeof entity.id !== "string" ||
		!entity.id.trim() ||
		typeof entity.mapId !== "string" ||
		!entity.mapId.trim()
	) {
		return false;
	}

	const mapState = maps.get(entity.mapId);

	if (!mapState) {
		return false;
	}

	// PREVENT DUPLICATE ENTITY IDS ACROSS THE WORLD.
	if (entities.has(entity.id)) {
		return false;
	}

	// VALIDATE ENTITY COORDINATES.
	if (!Number.isInteger(entity.x) || !Number.isInteger(entity.y)) {
		return false;
	}

	const map = mapState.definition;

	if (
		entity.x < 0 || entity.y < 0 ||
		entity.x >= map.width || entity.y >= map.height
	) {
		return false;
	}

	// ENSURE THE ENTITY IS ON A WALKABLE TILE.
	const tileId = map.tiles[entity.y][entity.x];
	const tileType = map.tileTypes[String(tileId)];

	if (!tileType || !tileType.walkable) {
		return false;
	}

	// REGISTER THE SAME ENTITY OBJECT IN BOTH REGISTRIES.
	mapState.entities.set(entity.id, entity);
	entities.set(entity.id, entity);
	mapState.lastUpdated = Date.now();
		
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

	const entity = mapState.entities.get(entityId);

	// VERIFY ENTITY OWNERSHIP AND REGISTRY CONSISTENCY.
	if (
		!entity ||
		entity.mapId !== mapId ||
		entities.get(entityId) !== entity
	) {
		return false;
	}

	// REMOVE THE ENTITY FROM BOTH REGISTRIES.
	mapState.entities.delete(entityId);
	entities.delete(entityId);

	mapState.lastUpdated = Date.now();

	console.log(
		`Entity ${entityId} removed from ${mapId}. Entities on map: ${mapState.entities.size}`
	);

	return true;
}

// TRANSFER AN ENTITY BETWEEN MAPS.
function transferEntity(entityId, sourceMapId, targetMapId, x, y) {
	
	const sourceMap = maps.get(sourceMapId);
	const targetMap = maps.get(targetMapId);

	// VALIDATE BOTH MAPS AND ENSURE THIS IS A REAL MAP TRANSFER.
	if (
		!sourceMap ||
		!targetMap ||
		sourceMapId === targetMapId
	) {
		return false;
	}

	// FIND THE ENTITY IN ITS SOURCE MAP.
	const entity = sourceMap.entities.get(entityId);

	// VERIFY THAT BOTH ENTITY REGISTRIES ARE CONSISTENT.
	if (
		!entity ||
		entity.mapId !== sourceMapId ||
		entities.get(entityId) !== entity
	) {
		return false;
	}

	// VALIDATE DESTINATION COORDINATES.
	if (!Number.isInteger(x) || !Number.isInteger(y)) {
		return false;
	}

	const targetDefinition = targetMap.definition;

	if (
		x < 0 || y < 0 ||
		x >= targetDefinition.width ||
		y >= targetDefinition.height
	) {
		return false;
	}

	// ENSURE THE DESTINATION TILE IS WALKABLE.
	const tileId = targetDefinition.tiles[y][x];
	const tileType = targetDefinition.tileTypes[String(tileId)];

	if (!tileType || !tileType.walkable) {
		return false;
	}

	// ENSURE THE DESTINATION DOES NOT ALREADY CONTAIN THIS ENTITY.
	if (targetMap.entities.has(entityId)) {
		return false;
	}

	// REMOVE THE ENTITY FROM ITS SOURCE MAP.
	sourceMap.entities.delete(entityId);

	// UPDATE ITS LOCATION.
	entity.mapId = targetMapId;
	entity.x = x;
	entity.y = y;

	// STOP ANY ACTIVE MOVEMENT.
	if (entity.movement) {
		entity.movement.moving = false;
	}

	// REGISTER IT IN THE DESTINATION MAP.
	targetMap.entities.set(entityId, entity);

	// UPDATE BOTH MAP TIMESTAMPS.
	const now = Date.now();

	sourceMap.lastUpdated = now;
	targetMap.lastUpdated = now;

	return true;
}


// UPDATE AN ENTITY
function updateEntity(entityId, mapId, updates) {

	const mapState = maps.get(mapId);

	if (!mapState || !updates || typeof updates !== "object" || Array.isArray(updates)) {
		return false;
	}

	const entity = mapState.entities.get(entityId);

	// VERIFY ENTITY OWNERSHIP AND REGISTRY CONSISTENCY.
	if (
		!entity ||
		entity.mapId !== mapId ||
		entities.get(entityId) !== entity
	) {
		return false;
	}

	// VERIFY THE MOVEMENT DATA IS VALID.
	if (
		!entity.movement ||
		typeof entity.movement !== "object" ||
		Array.isArray(entity.movement)
	) {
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

// GET AN ENTITY BY ITS GLOBAL ID.
function getEntityById(entityId) {

	return entities.get(entityId) || null;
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
	transferEntity,
	getEntity,
	getEntityById,
	updateEntity,
	updateEntityPosition,
	getMapEntities,
	getClientMapEntities,
	getPlayerEntity
};
