// Daily routines for Ariworld NPCs.

const routines = {
    elder: [
        { hour: 0,  state: "resting" },
        { hour: 6,  state: "wandering" },
        { hour: 7,  state: "working" },
        { hour: 12, state: "wandering" },
        { hour: 17, state: "working" },
        { hour: 21, state: "resting" }
    ]
};

// Find the scheduled activity for a given hour.
function getScheduledState(role, hour) {

    const routine = routines[role];

    if (!routine || !Number.isInteger(hour) ||
        hour < 0 || hour > 23) {
        return null;
    }

    let state = null;

    for (const entry of routine) {

        if (entry.hour > hour) break;

        state = entry.state;
    }

    return state;
}

module.exports = {
    routines,
    getScheduledState
};
