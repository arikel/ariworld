// ARIWORLD NPC GOAL EXECUTOR
const worldManager = require("../worldManager");
const npcStateMachine = require("./npcStateMachine");
const pathfinding = require("../world/pathfinding");

// AVAILABLE GOAL TYPES
const validGoalTypes = [
    "go_to_location",
    "work",
    "protect_village",
    "explore",
    "seek_help"
];

// CHECK WHETHER A GOAL TYPE IS SUPPORTED
function isValidGoalType(type) {

    return validGoalTypes.includes(type);
}


// VALIDATE AN NPC GOAL
function validateGoal(goal) {

    if (!goal || typeof goal !== "object") return false;
    if (!isValidGoalType(goal.type)) return false;

    if (goal.type === "go_to_location") {

        if (!goal.target || typeof goal.target !== "object") return false;

        const { mapId, x, y } = goal.target;

        if (typeof mapId !== "string") return false;
        if (!Number.isInteger(x) || !Number.isInteger(y)) return false;

        // The destination map must exist.
        const map = worldManager.getMap(mapId);
        if (!map) return false;

        // The destination must be inside the map.
        if (x < 0 || y < 0 || x >= map.width || y >= map.height) {
            return false;
        }

        // The destination tile must be walkable.
        const tileId = map.tiles[y][x];
        const tileType = map.tileTypes[String(tileId)];

        if (!tileType || !tileType.walkable) return false;
    }

    return true;
}

// EXECUTE A GO_TO_LOCATION GOAL
function executeGoToLocation(npc, goal) {

    if (!npc || !validateGoal(goal)) return "invalid";

    const target = goal.target;

    // The NPC must be on the destination map.
    if (npc.mapId !== target.mapId) {
        return "in_progress";
    }

    // Check whether the NPC has arrived.
    if (npc.x === target.x && npc.y === target.y) {
        return "arrived";
    }

    // Calculate the route only once.
    if (!goal.path) {

        const map = worldManager.getMap(npc.mapId);

        goal.path = pathfinding.findPath(
            map,
            npc.x,
            npc.y,
            target.x,
            target.y
        );

        if (!goal.path) {
            return "unreachable";
        }

        // Track the next position along the route.
        goal.pathIndex = 0;
    }

    return "in_progress";
}


// EXECUTE A SEEK_HELP GOAL
function executeSeekHelp(npc, goal) {

    if (!npc || !goal || !goal.target) {
        return "invalid";
    }

    // Reuse the existing travel system.
    return executeGoToLocation(npc, goal);
}

// UPDATE ONE NPC'S CURRENT GOAL
function updateNPCGoal(npc, brain) {

    if (!npc || !brain) return "invalid";

    const goal = npcStateMachine.getGoal(brain);

    // Nothing to do if the NPC has no goal.
    if (!goal) return "no_goal";

    // Reject malformed goals.
    if (!validateGoal(goal)) return "invalid";

    let result;

    // Execute the appropriate goal.
    switch (goal.type) {

        case "go_to_location":
            result = executeGoToLocation(npc, goal);
            break;
		case "seek_help":
			result = executeSeekHelp(npc, goal);
			break;
        default:
            return "not_implemented";
    }

    // Complete the goal when its objective is achieved.
    if (result === "arrived") {
        npcStateMachine.completeGoal(brain);
    }

    return result;
}

module.exports = {
    validGoalTypes,
    isValidGoalType,
    validateGoal,
    executeGoToLocation,
    updateNPCGoal
};

