// UNIQUE GOAL ID COUNTER
let nextGoalId = 1;

const validStates = [
	"idle",
	"wandering",
	"travelling",
	"working",
	"resting",
	"talking"
];

// Allowed transitions between NPC states.
const transitions = {

	idle: {
		start_wandering: "wandering",
		start_travelling: "travelling",
		start_working: "working",
		start_resting: "resting",
		start_talking: "talking"
	},

	wandering: {
		stop: "idle",
		start_travelling: "travelling",
		start_working: "working",
		start_resting: "resting",
		start_talking: "talking"
	},

	travelling: {
		arrived: "idle",
		start_wandering: "wandering",
		start_working: "working",
		start_resting: "resting",
		start_talking: "talking"
	},

	working: {
		finish_working: "idle",
		start_wandering: "wandering",
		start_resting: "resting",
		start_travelling: "travelling",
		start_talking: "talking"
	},

	resting: {
		wake_up: "idle",
		start_travelling: "travelling",
		start_talking: "talking"
	},

	talking: {
		stop_talking: "idle"
	}
};

// CREATE AN NPC BRAIN
function createBrain(initialState = "idle") {

    if (!validStates.includes(initialState)) {
        throw new Error(`Invalid NPC state: ${initialState}`);
    }

	return {
		state: initialState,
		stateChangedAt: Date.now(),
		previousState: null,

		// The currently active goal.
		goal: null,
		goalStartedAt: null,
		
		// The currently scheduled or active routine activity.
		activity: null,
		
		// Private data for autonomous wandering.
		wander: {
			route: null,
			pauseUntil: null
		},
		
		// The most recently completed or replaced goal.
		previousGoal: null,

		// Goals temporarily interrupted by higher-priority goals.
		suspendedGoals: [],

		// Server-side awareness and perception memory.
		awareness: {
			
			// Entities detected through sight.
			knownEntities: new Map(),
			
			// Entities already acknowledged through ambient speech.
			spokenAboutEntities: new Set(),
			
			// Sounds detected through hearing.
			heardSounds: new Map(),
			
			// Sightings reported by other entities.
			reportedSightings: new Map(),
			
			// Entities already encountered.
			encounterHistory: new Map(),

			// Entities already considered for a reaction.
			reactedEntities: new Set(),
			
			// Entities noticed but awaiting a reaction.
			pendingSightings: new Map()
		}
	};
}


function setGoal(brain, goal) {

    if (!brain || !goal || typeof goal !== "object") return false;
    if (!goal.type) return false;

    const newPriority = goal.priority ?? 1;

    if (typeof newPriority !== "number" || !Number.isFinite(newPriority)) {
        return false;
    }

    // A new goal must have higher priority than the active one.
    if (brain.goal) {

        const currentPriority = brain.goal.priority ?? 1;

        if (newPriority <= currentPriority) return false;

        // Suspend the current goal.
        brain.goal.status = "suspended";
        brain.suspendedGoals.push(brain.goal);
    }

    brain.previousGoal = brain.goal;

    // Create the new goal with a unique ID.
    brain.goal = {
        ...goal,
        id: `goal:${nextGoalId++}`,
        priority: newPriority,
        status: "active",
        progress: 0
    };

    brain.goalStartedAt = Date.now();

    return true;
}

// RESUME THE MOST RECENTLY SUSPENDED GOAL
function resumeGoal(brain) {

    if (!brain || brain.goal) return false;
    if (brain.suspendedGoals.length === 0) return false;

    const goal = brain.suspendedGoals.pop();

    goal.status = "active";

    // The NPC may have moved during the interruption.
    // Recalculate the route from the current position.
    delete goal.path;
    delete goal.pathIndex;

    brain.goal = goal;
    brain.goalStartedAt = Date.now();

    return true;
}

// CANCEL A GOAL BY ITS UNIQUE ID
function cancelGoal(brain, goalId) {

    if (!brain || typeof goalId !== "string") return false;

    // Check the active goal first.
    if (brain.goal && brain.goal.id === goalId) {

        const cancelledGoal = brain.goal;

        cancelledGoal.status = "cancelled";

        brain.previousGoal = cancelledGoal;
        brain.goal = null;
        brain.goalStartedAt = null;

        // Resume the most recently suspended goal, if available.
        resumeGoal(brain);

        return true;
    }

    // Otherwise, look through suspended goals.
    const index = brain.suspendedGoals.findIndex(
        goal => goal.id === goalId
    );

    if (index === -1) return false;

    const cancelledGoal = brain.suspendedGoals[index];

    cancelledGoal.status = "cancelled";

    brain.suspendedGoals.splice(index, 1);

    return true;
}

// CLEAR THE CURRENT NPC GOAL
function clearGoal(brain) {

    if (!brain || !brain.goal) {
        return false;
    }

    brain.previousGoal = brain.goal;
    brain.goal = null;
    brain.goalStartedAt = null;

    return true;
}

// COMPLETE THE CURRENT NPC GOAL
function completeGoal(brain) {

    if (!brain || !brain.goal) {
        return false;
    }
	
	// Mark the goal as completed.
	brain.goal.status = "completed";
	
    // Remember the completed goal.
    brain.previousGoal = brain.goal;

    // Clear the current objective.
    brain.goal = null;
    brain.goalStartedAt = null;

    return true;
}

// GET THE CURRENT NPC GOAL
function getGoal(brain) {

    if (!brain) {
        return null;
    }

    return brain.goal;
}

// UPDATE THE PROGRESS OF THE CURRENT NPC GOAL
function updateGoalProgress(brain, progress) {

    if (!brain || !brain.goal) {
        return false;
    }

    if (
        typeof progress !== "number" ||
        !Number.isFinite(progress) ||
        progress < 0 ||
        progress > 100
    ) {
        return false;
    }

    brain.goal.progress = progress;

    return true;
}

// TRANSITION TO ANOTHER STATE
function transition(brain, event) {

    if (!brain || !transitions[brain.state]) {
        return false;
    }

    const nextState = transitions[brain.state][event];

    if (!nextState) {
        return false;
    }

    brain.state = nextState;
    brain.stateChangedAt = Date.now();

    return true;
}

module.exports = {
    createBrain,
    transition,
    setGoal,
    resumeGoal,
    clearGoal,
    completeGoal,
    getGoal,
    cancelGoal,
    updateGoalProgress,
    validStates
};
