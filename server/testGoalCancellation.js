const npcStateMachine = require("./entities/npcStateMachine");

const brain = npcStateMachine.createBrain("wandering");

// Assign the original goal.
npcStateMachine.setGoal(brain, {
    type: "go_to_location",
    priority: 1
});

const originalId = brain.goal.id;

// Interrupt it with an emergency.
npcStateMachine.setGoal(brain, {
    type: "go_to_location",
    priority: 10
});

const emergencyId = brain.goal.id;

// Interrupt again with a critical emergency.
npcStateMachine.setGoal(brain, {
    type: "go_to_location",
    priority: 20
});

const criticalId = brain.goal.id;

console.log("Original ID:", originalId);
console.log("Emergency ID:", emergencyId);
console.log("Critical ID:", criticalId);

console.log("\nInitial state:");
console.log("Active:", brain.goal.id);
console.log("Suspended:", brain.suspendedGoals.map(g => g.id));

// Cancel the suspended original goal.
console.log("\nCancel original:", 
    npcStateMachine.cancelGoal(brain, originalId));

console.log("Active:", brain.goal.id);
console.log("Suspended:", brain.suspendedGoals.map(g => g.id));

// Cancel the active critical goal.
console.log("\nCancel critical:", 
    npcStateMachine.cancelGoal(brain, criticalId));

console.log("Active:", brain.goal && brain.goal.id);
console.log("Suspended:", brain.suspendedGoals.map(g => g.id));

// Cancel the remaining emergency.
console.log("\nCancel emergency:", 
    npcStateMachine.cancelGoal(brain, emergencyId));

console.log("Active:", brain.goal);
console.log("Suspended:", brain.suspendedGoals.length);

// Try cancelling an already cancelled goal.
console.log("\nCancel emergency again:",
    npcStateMachine.cancelGoal(brain, emergencyId));
