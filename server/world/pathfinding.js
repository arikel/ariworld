// ARIWORLD PATHFINDING

// FOUR-DIRECTIONAL MOVEMENT
const directions = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 }
];

// CHECK WHETHER A TILE CAN BE WALKED ON
function isWalkable(map, x, y) {

    if (
        x < 0 || y < 0 ||
        x >= map.width || y >= map.height
    ) {
        return false;
    }

    const tileId = map.tiles[y][x];
    const tileType = map.tileTypes[String(tileId)];

    return !!(tileType && tileType.walkable);
}

// ESTIMATE DISTANCE TO THE DESTINATION
function heuristic(x, y, targetX, targetY) {

    return Math.abs(x - targetX) +
           Math.abs(y - targetY);
}

// FIND A PATH USING A*
function findPath(map, startX, startY, targetX, targetY) {

    if (!map) return null;

    if (
        !isWalkable(map, startX, startY) ||
        !isWalkable(map, targetX, targetY)
    ) {
        return null;
    }

    const startKey = `${startX},${startY}`;
    const targetKey = `${targetX},${targetY}`;

    const openSet = [{
        x: startX,
        y: startY,
        key: startKey
    }];

    const cameFrom = new Map();

    const gScore = new Map();
    const fScore = new Map();

    gScore.set(startKey, 0);
    fScore.set(
        startKey,
        heuristic(startX, startY, targetX, targetY)
    );

    while (openSet.length > 0) {

        // Find the position with the lowest estimated total cost.
        let bestIndex = 0;

        for (let i = 1; i < openSet.length; i++) {

            const currentScore =
                fScore.get(openSet[i].key) ?? Infinity;

            const bestScore =
                fScore.get(openSet[bestIndex].key) ?? Infinity;

            if (currentScore < bestScore) {
                bestIndex = i;
            }
        }

        const current = openSet.splice(bestIndex, 1)[0];

        // Destination reached.
        if (current.key === targetKey) {

            const path = [];
            let key = targetKey;

            while (key !== startKey) {

                const [x, y] = key.split(",").map(Number);

                path.unshift({ x, y });

                key = cameFrom.get(key);
            }

            return path;
        }

        // Examine neighbouring positions.
        for (const direction of directions) {

            const x = current.x + direction.dx;
            const y = current.y + direction.dy;

            if (!isWalkable(map, x, y)) {
                continue;
            }

            const neighbourKey = `${x},${y}`;

            const tentativeGScore =
                (gScore.get(current.key) ?? Infinity) + 1;

            if (
                tentativeGScore <
                (gScore.get(neighbourKey) ?? Infinity)
            ) {

                cameFrom.set(neighbourKey, current.key);

                gScore.set(neighbourKey, tentativeGScore);

                fScore.set(
                    neighbourKey,
                    tentativeGScore +
                    heuristic(x, y, targetX, targetY)
                );

                if (!openSet.some(node => node.key === neighbourKey)) {
                    openSet.push({
                        x,
                        y,
                        key: neighbourKey
                    });
                }
            }
        }
    }

    // No route exists.
    return null;
}

module.exports = {
    directions,
    isWalkable,
    heuristic,
    findPath
};

