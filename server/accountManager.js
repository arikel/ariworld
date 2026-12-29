const db = require("./database");
const bcrypt = require("bcryptjs");
const { caseFold } = require("unicode-case-folding");
const { isMixedScript } = require("unicode-script");

// Prepared statements
const findAccount = db.prepare(`
    SELECT id, password_hash, role, suspended
    FROM accounts
    WHERE username = ?
`);

const createAccount = db.prepare(`
    INSERT INTO accounts (username, password_hash, email)
    VALUES (?, ?, ?)
`);

const updateLastLogin = db.prepare(`
    UPDATE accounts
    SET last_login = CURRENT_TIMESTAMP
    WHERE id = ?
`);


// REGISTER
async function register(username, password, email) {

    if (!username || !password) {
        return {
            success: false,
            message: "Username and password are required."
        };
    }

    if (username.length < 3 || username.length > 20) {
        return {
            success: false,
            message: "Username must be between 3 and 20 characters."
        };
    }

    if (password.length < 8) {
        return {
            success: false,
            message: "Password must contain at least 8 characters."
        };
    }

    if (findAccount.get(username)) {
        return {
            success: false,
            message: "Username already exists."
        };
    }

    const hash = await bcrypt.hash(password, 10);

    try {
        const result = createAccount.run(
            username,
            hash,
            email || null
        );

        return {
            success: true,
            accountId: result.lastInsertRowid
        };

    } catch (err) {
        if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return {
                success: false,
                message: "Username already exists."
            };
        }

        throw err;
    }
}


// LOGIN
async function login(username, password) {

    if (!username || !password) {
        return {
            success: false,
            message: "Username and password are required."
        };
    }

    // Find account, including its role
    const account = findAccount.get(username);

    if (!account) {
        return {
            success: false,
            message: "Invalid username or password."
        };
    }

    // Verify password
    const passwordMatches = await bcrypt.compare(
        password,
        account.password_hash
    );

    if (!passwordMatches) {
        return {
            success: false,
            message: "Invalid username or password."
        };
    }
if (account.suspended === 1) {
    return {
        success: false,
        message: "This account has been suspended."
    };
}
    // Update last login
    updateLastLogin.run(account.id);

    return {
        success: true,
        accountId: account.id,
        username: username,
        role: account.role
    };
}

///////////////////////////////////////
// ADMIN: LIST ACCOUNTS
function listAccounts() {

    return db.prepare(`
        SELECT
            id,
            username,
            email,
            role,
suspended,
created_at,
last_login
        FROM accounts
        ORDER BY id ASC
    `).all();

}


// ADMIN: DASHBOARD STATISTICS
function getDashboardStats() {

    return db.prepare(`
        SELECT
            COUNT(*) AS totalAccounts,
            SUM(CASE WHEN role = 'player' THEN 1 ELSE 0 END) AS totalPlayers,
            SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS totalAdmins
        FROM accounts
    `).get();

}


// ADMIN: CHANGE ACCOUNT ROLE
function setAccountRole(accountId, newRole, adminAccountId) {

    // Validate account ID
    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return {
            success: false,
            message: "Invalid account ID."
        };
    }

    // Validate requested role
    if (newRole !== "player" && newRole !== "admin") {
        return {
            success: false,
            message: "Invalid role."
        };
    }

    // Prevent administrators from changing their own role
    if (accountId === adminAccountId) {
        return {
            success: false,
            message: "You cannot change your own administrator role."
        };
    }

    // Perform checks and update inside one transaction
    const changeRole = db.transaction(() => {

        const account = db.prepare(`
            SELECT id, role
            FROM accounts
            WHERE id = ?
        `).get(accountId);

        if (!account) {
            return {
                success: false,
                message: "Account not found."
            };
        }

        // Protect the last administrator
        if (account.role === "admin" && newRole === "player") {

            const adminCount = db.prepare(`
                SELECT COUNT(*) AS count
                FROM accounts
                WHERE role = 'admin'
            `).get().count;

            if (adminCount <= 1) {
                return {
                    success: false,
                    message: "Cannot demote the last administrator."
                };
            }
        }

        db.prepare(`
            UPDATE accounts
            SET role = ?
            WHERE id = ?
        `).run(newRole, accountId);

        return {
            success: true,
            message: "Account role updated successfully.",
            accountId: accountId,
            role: newRole
        };
    });

    return changeRole();
}


// ADMIN: SUSPEND OR RESTORE ACCOUNT
function setAccountSuspension(accountId, suspended, adminAccountId) {

    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return {
            success: false,
            message: "Invalid account ID."
        };
    }

    if (typeof suspended !== "boolean") {
        return {
            success: false,
            message: "Invalid suspension status."
        };
    }

    // Prevent administrators from suspending themselves
    if (accountId === adminAccountId && suspended) {
        return {
            success: false,
            message: "You cannot suspend your own account."
        };
    }

    const changeSuspension = db.transaction(() => {

        const account = db.prepare(`
            SELECT id, role, suspended
            FROM accounts
            WHERE id = ?
        `).get(accountId);

        if (!account) {
            return {
                success: false,
                message: "Account not found."
            };
        }

        // Protect the last active administrator
        if (account.role === "admin" && suspended) {

            const activeAdmins = db.prepare(`
                SELECT COUNT(*) AS count
                FROM accounts
                WHERE role = 'admin' AND suspended = 0
            `).get().count;

            if (activeAdmins <= 1) {
                return {
                    success: false,
                    message: "Cannot suspend the last active administrator."
                };
            }
        }

        db.prepare(`
            UPDATE accounts
            SET suspended = ?
            WHERE id = ?
        `).run(suspended ? 1 : 0, accountId);

        return {
            success: true,
            message: suspended
                ? "Account suspended successfully."
                : "Account restored successfully.",
            accountId: accountId,
            suspended: suspended
        };
    });

    return changeSuspension();
}
// CHARACTER NAME VALIDATION
function validateCharacterName(name) {

    if (typeof name !== "string") {
        return {
            success: false,
            message: "Character name must be text."
        };
    }

    if (name !== name.trim()) {
        return {
            success: false,
            message: "Character name cannot start or end with spaces."
        };
    }

    const segments = [
        ...new Intl.Segmenter("en", {
            granularity: "grapheme"
        }).segment(name)
    ];

    if (segments.length < 2 || segments.length > 24) {
        return {
            success: false,
            message: "Character name must be between 2 and 24 characters."
        };
    }

    // Allow letters, combining marks, numbers, spaces,
    // hyphens and apostrophes.
    if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} '-]*[\p{L}\p{M}\p{N}]$/u.test(name)) {
        return {
            success: false,
            message: "Character name contains unsupported characters."
        };
    }

    if (/\s{2,}/u.test(name)) {
        return {
            success: false,
            message: "Character name cannot contain repeated spaces."
        };
    }

    if (isMixedScript(name)) {
        return {
            success: false,
            message: "Character name cannot mix unrelated writing systems."
        };
    }

    return {
        success: true
    };
}


// CREATE CHARACTER
function createCharacter(accountId, name) {

    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return {
            success: false,
            message: "Invalid account."
        };
    }

    const validation = validateCharacterName(name);

    if (!validation.success) {
        return validation;
    }

    const account = db.prepare(`
        SELECT id, suspended
        FROM accounts
        WHERE id = ?
    `).get(accountId);

    if (!account || account.suspended === 1) {
        return {
            success: false,
            message: "Account not found or suspended."
        };
    }

    const nameKey = caseFold(
        name.normalize("NFKC")
    ).normalize("NFKC");

    try {
        const result = db.prepare(`
            INSERT INTO characters (account_id, name, name_key)
            VALUES (?, ?, ?)
        `).run(accountId, name, nameKey);

        return {
            success: true,
            characterId: Number(result.lastInsertRowid),
            name: name,
            message: "Character created successfully."
        };

    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return {
                success: false,
                message: "That character name is already taken."
            };
        }

        throw error;
    }
}


// GET CHARACTERS
function getCharacters(accountId) {

    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return [];
    }

    return db.prepare(`
        SELECT
            id,
            name,
            map_id,
            x,
            y,
            level,
            hp,
            mp
        FROM characters
        WHERE account_id = ?
        ORDER BY id ASC
    `).all(accountId);
}


// DELETE CHARACTER
function deleteCharacter(characterId, requestingAccountId) {

    if (!Number.isSafeInteger(characterId) || characterId < 1 ||
        !Number.isSafeInteger(requestingAccountId) || requestingAccountId < 1) {

        return {
            success: false,
            message: "Invalid character or account ID."
        };
    }

    const deleteTransaction = db.transaction(() => {

        const requester = db.prepare(`
            SELECT id, role, suspended
            FROM accounts
            WHERE id = ?
        `).get(requestingAccountId);

        if (!requester || requester.suspended === 1) {
            return {
                success: false,
                message: "Account authorization failed."
            };
        }

        const character = db.prepare(`
            SELECT id, account_id, name
            FROM characters
            WHERE id = ?
        `).get(characterId);

        if (!character) {
            return {
                success: false,
                message: "Character not found."
            };
        }

        // Players may only delete their own characters.
        // Administrators may delete any character.
        if (requester.role !== "admin" &&
            character.account_id !== requestingAccountId) {

            return {
                success: false,
                message: "You are not allowed to delete this character."
            };
        }

        db.prepare(`
            DELETE FROM characters
            WHERE id = ?
        `).run(characterId);

        return {
            success: true,
            message: "Character deleted successfully.",
            characterId: character.id,
            name: character.name
        };
    });

    return deleteTransaction();
}



// GET A CHARACTER BELONGING TO AN ACCOUNT
function getCharacterForAccount(accountId, characterId) {

    if (
        !Number.isSafeInteger(accountId) || accountId < 1 ||
        !Number.isSafeInteger(characterId) || characterId < 1
    ) {
        return null;
    }

    return db.prepare(`
        SELECT
            c.id,
            c.account_id,
            c.name,
            c.map_id,
            c.x,
            c.y,
            c.level,
            c.hp,
            c.mp
        FROM characters c
        JOIN accounts a ON a.id = c.account_id
        WHERE c.id = ?
          AND c.account_id = ?
          AND a.suspended = 0
    `).get(characterId, accountId) || null;
}


// UPDATE CHARACTER POSITION
function updateCharacterPosition(accountId, characterId, x, y, mapId = null) {

    // Validate IDs, coordinates and optional map ID.
    if (
        !Number.isSafeInteger(accountId) || accountId < 1 ||
        !Number.isSafeInteger(characterId) || characterId < 1 ||
        !Number.isSafeInteger(x) ||
        !Number.isSafeInteger(y) ||
        x < 0 ||
        y < 0 ||
        (
            mapId !== null &&
            (
                typeof mapId !== "string" ||
                !/^[a-z0-9_-]+$/i.test(mapId)
            )
        )
    ) {
        return false;
    }

    // Update only a character belonging to an active account.
    const result = db.prepare(`
        UPDATE characters
        SET map_id = COALESCE(?, map_id),
            x = ?,
            y = ?
        WHERE id = ?
          AND account_id = ?
          AND EXISTS (
              SELECT 1
              FROM accounts
              WHERE accounts.id = characters.account_id
                AND accounts.suspended = 0
          )
    `).run(mapId, x, y, characterId, accountId);

    return result.changes === 1;
}


// CHECK CURRENT ADMINISTRATOR STATUS
function isActiveAdmin(accountId) {

    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return false;
    }

    const account = db.prepare(`
        SELECT role, suspended
        FROM accounts
        WHERE id = ?
    `).get(accountId);

    return Boolean(
        account &&
        account.role === "admin" &&
        account.suspended !== 1
    );
}
// EXPORT

// ADMIN: DELETE ACCOUNT
function deleteAccount(accountId, adminAccountId) {

    // Validate account ID
    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        return {
            success: false,
            message: "Invalid account ID."
        };
    }

    // Validate administrator ID
    if (!Number.isSafeInteger(adminAccountId) || adminAccountId < 1) {
        return {
            success: false,
            message: "Invalid administrator ID."
        };
    }

    // Prevent administrators from deleting themselves
    if (accountId === adminAccountId) {
        return {
            success: false,
            message: "You cannot delete your own account."
        };
    }

    const deleteAccountTransaction = db.transaction(() => {

        // Verify the requesting administrator
        const admin = db.prepare(`
            SELECT id, role, suspended
            FROM accounts
            WHERE id = ?
        `).get(adminAccountId);

        if (!admin || admin.role !== "admin" || admin.suspended === 1) {
            return {
                success: false,
                message: "Administrator authorization failed."
            };
        }

        // Find the account being deleted
        const account = db.prepare(`
            SELECT id, username, role, suspended
            FROM accounts
            WHERE id = ?
        `).get(accountId);

        if (!account) {
            return {
                success: false,
                message: "Account not found."
            };
        }

        // Protect the last administrator
        if (account.role === "admin") {

            const adminCount = db.prepare(`
                SELECT COUNT(*) AS count
                FROM accounts
                WHERE role = 'admin'
            `).get().count;

            const activeAdminCount = db.prepare(`
                SELECT COUNT(*) AS count
                FROM accounts
                WHERE role = 'admin' AND suspended = 0
            `).get().count;

            if (adminCount <= 1 ||
                (account.suspended === 0 && activeAdminCount <= 1)) {

                return {
                    success: false,
                    message: "Cannot delete the last administrator."
                };
            }
        }

        // Delete account. Associated characters are deleted automatically.
        db.prepare(`
            DELETE FROM accounts
            WHERE id = ?
        `).run(accountId);

        return {
            success: true,
            message: "Account deleted successfully.",
            accountId: accountId,
            username: account.username
        };
    });

    return deleteAccountTransaction();
}
module.exports = {
    register,
    login,
    listAccounts,
    getDashboardStats,
    setAccountRole,
    setAccountSuspension,
    deleteAccount,
    createCharacter,
    getCharacters,
    getCharacterForAccount,
    deleteCharacter,
    updateCharacterPosition,
    isActiveAdmin
};


