// ARIWORLD WORLD CLOCK

// Duration of one game minute in real milliseconds.
let gameMinuteDuration = 1000;

// Current world time.
let worldTime = {
    day: 1,
    hour: 6,
    minute: 0
};

// Clock timer.
let clockTimer = null;
let lastAnnouncedHour = worldTime.hour;

// Systems listening for hour changes.
const hourChangeListeners = new Set();

function onHourChanged(listener) {
    if (typeof listener !== "function") return false;

    hourChangeListeners.add(listener);
    return true;
}

// Advance the world by one minute.
function advanceMinute() {

    worldTime.minute++;

    if (worldTime.minute >= 60) {
        worldTime.minute = 0;
        worldTime.hour++;
    }

    if (worldTime.hour >= 24) {
        worldTime.hour = 0;
        worldTime.day++;
    }
    
	// Notify listeners when a new world hour begins.
    if (worldTime.hour !== lastAnnouncedHour) {
        lastAnnouncedHour = worldTime.hour;

        for (const listener of hourChangeListeners) {
            listener(getTime());
        }
    }
}

// Return a copy of the current world time.
function getTime() {
    return { ...worldTime };
}
// Determine the current period of the day.
function getTimeOfDay() {

    const hour = worldTime.hour;

    if (hour < 5) return "night";
    if (hour < 7) return "dawn";
    if (hour < 12) return "morning";
    if (hour < 17) return "afternoon";
    if (hour < 21) return "evening";

    return "night";
}

// Return a human-readable representation of world time.
function getFormattedTime() {

    const time = getTime();

    const hour = String(time.hour).padStart(2, "0");
    const minute = String(time.minute).padStart(2, "0");

    return `Day ${time.day} - ${hour}:${minute}`;
}

// Change the speed of world time.
function setSpeed(speed) {

    if (typeof speed !== "number" || !Number.isFinite(speed) || speed <= 0) {
        return false;
    }

    gameMinuteDuration = 1000 / speed;

    // Restart the timer with the new duration if already running.
    if (clockTimer) {
        stop();
        start();
    }

    return true;
}

// Start the world clock.
function start() {

    // Prevent multiple clocks running simultaneously.
    if (clockTimer) return;

    clockTimer = setInterval(() => {
        advanceMinute();
    }, gameMinuteDuration);
}

// Stop the world clock.
function stop() {

    if (!clockTimer) return;

    clearInterval(clockTimer);
    clockTimer = null;
}


module.exports = {
    advanceMinute,
    getTime,
    start,
    stop,
    setSpeed,
    getTimeOfDay,
    getFormattedTime,
    onHourChanged
};
