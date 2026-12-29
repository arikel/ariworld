const accountManager = require("./accountManager");
const db = require("./database");

// Find an existing account to use for testing
const account = db.prepare(`
    SELECT id FROM accounts
    WHERE suspended = 0
    ORDER BY id
    LIMIT 1
`).get();

if (!account) {
    console.log("No active account found. Create an account first.");
    process.exit(1);
}

const accountId = account.id;

console.log("\nTesting character creation...");

const first = accountManager.createCharacter(
    accountId,
    "TestArikel"
);

console.log("First character:", first);

console.log("\nTesting duplicate name...");

const duplicate = accountManager.createCharacter(
    accountId,
    "testarikel"
);

console.log("Duplicate:", duplicate);

console.log("\nTesting Unicode name...");

const unicode = accountManager.createCharacter(
    accountId,
    "Élodie"
);

console.log("Unicode:", unicode);

console.log("\nListing characters...");

console.log(accountManager.getCharacters(accountId));

if (first.success) {
    console.log("\nTesting character deletion...");

    console.log(
        accountManager.deleteCharacter(
            first.characterId,
            accountId
        )
    );
}

if (unicode.success) {
    accountManager.deleteCharacter(
        unicode.characterId,
        accountId
    );
}

console.log("\nTest finished.");
