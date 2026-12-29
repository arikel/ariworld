const fs = require("fs");
const path = require("path");

const MAP_DATA_DIRECTORY = path.join(__dirname, "data");

function getMap(mapId) {

    // Only allow simple map IDs, such as "start".
    if (
        typeof mapId !== "string" ||
        !/^[a-z0-9_-]+$/i.test(mapId)
    ) {
        throw new Error("Invalid map ID.");
    }

    const mapPath = path.join(
        MAP_DATA_DIRECTORY,
        `${mapId}.json`
    );

    // Read and parse the map file.
    let map;

    try {
        const fileContents = fs.readFileSync(mapPath, "utf8");
        map = JSON.parse(fileContents);
    } catch (error) {
        throw new Error(
            `Could not load map "${mapId}": ${error.message}`
        );
    }

    // Check the basic map structure.
    if (!map || typeof map !== "object" || Array.isArray(map)) {
        throw new Error(`Map "${mapId}" has an invalid structure.`);
    }

    if (map.id !== mapId) {
        throw new Error(`Map ID does not match its filename: "${mapId}".`);
    }

    if (typeof map.name !== "string" || map.name.length === 0) {
        throw new Error(`Map "${mapId}" has an invalid name.`);
    }

    if (
        !Number.isSafeInteger(map.width) ||
        map.width < 1 ||
        map.width > 200
    ) {
        throw new Error(`Map "${mapId}" has an invalid width.`);
    }

    if (
        !Number.isSafeInteger(map.height) ||
        map.height < 1 ||
        map.height > 200
    ) {
        throw new Error(`Map "${mapId}" has an invalid height.`);
    }

    if (
        !Number.isSafeInteger(map.tileSize) ||
        map.tileSize < 8 ||
        map.tileSize > 128
    ) {
        throw new Error(`Map "${mapId}" has an invalid tile size.`);
    }

    // Check the tile type definitions.
    if (
        !map.tileTypes ||
        typeof map.tileTypes !== "object" ||
        Array.isArray(map.tileTypes)
    ) {
        throw new Error(`Map "${mapId}" has invalid tile types.`);
    }

    for (const [tileId, tileType] of Object.entries(map.tileTypes)) {

        if (!/^\d+$/.test(tileId)) {
            throw new Error(`Map "${mapId}" has an invalid tile type ID.`);
        }

        if (
            !tileType ||
            typeof tileType.name !== "string" ||
            typeof tileType.color !== "string" ||
            !/^#[0-9a-fA-F]{6}$/.test(tileType.color) ||
            typeof tileType.walkable !== "boolean"
        ) {
            throw new Error(
                `Map "${mapId}" has an invalid definition for tile type ${tileId}.`
            );
        }
    }

    // Check the tile grid dimensions.
    if (
        !Array.isArray(map.tiles) ||
        map.tiles.length !== map.height
    ) {
        throw new Error(`Map "${mapId}" has an invalid number of rows.`);
    }

    for (let y = 0; y < map.height; y++) {

        const row = map.tiles[y];

        if (!Array.isArray(row) || row.length !== map.width) {
            throw new Error(
                `Map "${mapId}" has an invalid row at position ${y}.`
            );
        }

        for (let x = 0; x < map.width; x++) {

            const tileId = row[x];

            if (
                !Number.isSafeInteger(tileId) ||
                !Object.prototype.hasOwnProperty.call(
                    map.tileTypes,
                    String(tileId)
                )
            ) {
                throw new Error(
                    `Map "${mapId}" contains an unknown tile at (${x}, ${y}).`
                );
            }
        }
    }
    // Check map transitions.
    if (map.transitions !== undefined) {

        if (!Array.isArray(map.transitions)) {
            throw new Error(
                `Map "${mapId}" has invalid transitions.`
            );
        }

        const transitionPositions = new Set();

        for (const transition of map.transitions) {

            if (
                !transition ||
                !Number.isSafeInteger(transition.x) ||
                !Number.isSafeInteger(transition.y) ||
                transition.x < 0 ||
                transition.y < 0 ||
                transition.x >= map.width ||
                transition.y >= map.height
            ) {
                throw new Error(
                    `Map "${mapId}" has an invalid transition position.`
                );
            }

            const positionKey =
                `${transition.x},${transition.y}`;

            if (transitionPositions.has(positionKey)) {
                throw new Error(
                    `Map "${mapId}" has duplicate transitions at ${positionKey}.`
                );
            }

            transitionPositions.add(positionKey);
			const sourceTileId = map.tiles[transition.y][transition.x];
			const sourceTileType = map.tileTypes[String(sourceTileId)];

			if (!sourceTileType.walkable) {
				throw new Error(
					`Map "${mapId}" has a transition on a blocked tile at (${transition.x}, ${transition.y}).`
				);
			}
            if (
                typeof transition.targetMap !== "string" ||
                !/^[a-z0-9_-]+$/i.test(transition.targetMap) ||
                !Number.isSafeInteger(transition.targetX) ||
                !Number.isSafeInteger(transition.targetY) ||
                transition.targetX < 0 ||
                transition.targetY < 0
            ) {
                throw new Error(
                    `Map "${mapId}" has an invalid transition destination.`
                );
            }
        }
    }
    
    return map;
}

// GET ALL AVAILABLE MAP IDs
function getMapIds() {

    const files = fs.readdirSync(MAP_DATA_DIRECTORY);

    return files
        .filter(file => file.endsWith(".json"))
        .map(file => file.slice(0, -5))
        .filter(mapId => /^[a-z0-9_-]+$/i.test(mapId))
        .sort();
}

module.exports = {
    getMap,
    getMapIds
};


