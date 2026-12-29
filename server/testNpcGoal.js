const worldManager = require("./worldManager");
const entityFactory = require("./entities/entityFactory");
const npcManager = require("./entities/npcManager");

// Initialize the world.
worldManager.initialize();

const npc = entityFactory.createEntity({
    id: "npc:test",
    type: "npc",
    name: "Test Elder",
    mapId: "start",
    x: 5,
    y: 4
});

npc.data.role = "elder";

worldManager.addEntity(npc);
npcManager.start();

const brain = npcManager.getBrain("npc:test");

const originalGoal = {
    type: "go_to_location",
    priority: 1,
    target: { mapId: "start", x: 10, y: 4 }
};

console.log("Original goal assigned:",
    npcManager.assignGoal("npc:test", originalGoal)
);

let stage = 0;

const checkTimer = setInterval(() => {

    const currentNPC = worldManager.getEntity("npc:test", "start");

    if (!currentNPC) return;

    // First emergency: interrupt the normal journey.
    if (stage === 0 && currentNPC.x === 6 && currentNPC.y === 4) {

        stage = 1;

        const emergencyGoal = {
            type: "go_to_location",
            priority: 10,
            target: { mapId: "start", x: 6, y: 7 }
        };

        console.log("\nVillage emergency:",
            npcManager.assignGoal("npc:test", emergencyGoal)
        );
    }

    // Critical emergency: interrupt the first emergency.
    if (stage === 1 && brain.goal &&
        brain.goal.priority === 10 &&
        currentNPC.y !== 4) {

        stage = 2;

        const criticalGoal = {
            type: "go_to_location",
            priority: 20,
            target: { mapId: "start", x: 3, y: 6 }
        };

        console.log("\nCritical emergency:",
            npcManager.assignGoal("npc:test", criticalGoal)
        );
        
        // Try to interrupt the critical emergency with a lower priority.
		const lowPriorityGoal = {
			type: "go_to_location",
			priority: 5,
			target: { mapId: "start", x: 8, y: 5 }
		};

		console.log("\nLower-priority goal accepted:",
			npcManager.assignGoal("npc:test", lowPriorityGoal)
		);

		console.log("Active priority:", brain.goal.priority);
		console.log("Suspended goals:", brain.suspendedGoals.length);
		
		// Try to interrupt the critical emergency with an equal priority.
		const equalPriorityGoal = {
			type: "go_to_location",
			priority: 20,
			target: { mapId: "start", x: 8, y: 5 }
		};

		console.log("\nEqual-priority goal accepted:",
			npcManager.assignGoal("npc:test", equalPriorityGoal)
		);

		console.log("Active priority:", brain.goal.priority);
		console.log("Suspended goals:", brain.suspendedGoals.length);
    }

    console.log(
        "Position:", currentNPC.x, currentNPC.y,
        "| Priority:", brain.goal ? brain.goal.priority : "none",
        "| Suspended:", brain.suspendedGoals.length
    );

    if (stage === 2 && !brain.goal &&
        brain.suspendedGoals.length === 0) {

        clearInterval(checkTimer);
        clearTimeout(safetyTimer);
        npcManager.stop();

        console.log("\nTEST FINISHED");
        console.log("Final position:", currentNPC.x, currentNPC.y);
        console.log("Final state:", brain.state);
    }

}, 250);

// Safety timeout.
const safetyTimer = setTimeout(() => {

    clearInterval(checkTimer);
    npcManager.stop();

    console.log("Test timed out.");
    console.log("Active goal:", brain.goal);
    console.log("Suspended goals:", brain.suspendedGoals.length);

}, 45000);
