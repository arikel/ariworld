
const SERVER_URL = "ws://localhost:3000";

let ws = null;
let authenticated = false;
let adminAccountId = null;

// Interface elements
const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");

const adminLoginForm = document.getElementById("adminLoginForm");
const adminInfo = document.getElementById("adminInfo");

const playersButton = document.getElementById("playersButton");
const logoutButton = document.getElementById("logoutButton");
const playerManagement = document.getElementById("playerManagement");


// CONNECT TO SERVER
function connect() {

    message.textContent = "Connecting to game server...";

    ws = new WebSocket(SERVER_URL);

    ws.addEventListener("open", () => {
        message.textContent = "Connected. Please log in.";
    });

    ws.addEventListener("message", (event) => {

        let response;

        try {
            response = JSON.parse(event.data);
        } catch (error) {
            message.textContent = "Invalid server response.";
            return;
        }

        console.log("Admin server:", response);

        handleMessage(response);

    });

    ws.addEventListener("close", () => {

        authenticated = false;

        loginScreen.hidden = false;
        dashboard.hidden = true;

        message.textContent = "Disconnected from server.";

    });

    ws.addEventListener("error", () => {
        message.textContent = "Connection error.";
    });

}


// SEND MESSAGE
/*
function sendMessage(data) {

    if (!ws || ws.readyState !== WebSocket.OPEN) {
        message.textContent = "Not connected to server.";
        return false;
    }

    ws.send(JSON.stringify(data));
    return true;

}
*/
function sendMessage(data) {

    if (!ws || ws.readyState !== WebSocket.OPEN) {
        message.textContent = "Not connected to server.";
        console.error("WebSocket is not connected.");
        return false;
    }

    console.log("Sending to server:", data);

    ws.send(JSON.stringify(data));
    return true;

}

// HANDLE SERVER RESPONSES
function handleMessage(response) {

    switch (response.type) {

        case "welcome":
            break;


        case "login_success":

            // Only allow admins into this dashboard
            if (response.role !== "admin") {

                message.textContent =
                    "Access denied. Administrator privileges required.";

                ws.close();
                return;

            }

            authenticated = true;
			adminAccountId = response.accountId;
            loginScreen.hidden = true;
            dashboard.hidden = false;

            adminInfo.textContent =
                "Logged in as: " +
                response.username +
                " | Account ID: " +
                response.accountId;

            message.textContent = "";

            // Request dashboard data
            sendMessage({ type: "admin_stats" });
            sendMessage({ type: "admin_list_accounts" });

            break;


        case "login_error":

            message.textContent = response.message;
            break;


        case "admin_stats_success":

            displayStats(response.stats);
            break;


        case "admin_accounts_success":

            displayAccounts(response.accounts);
            break;

		case "admin_set_role_result":
    if (response.success) {
        alert(response.message);
    } else {
        alert("Role change failed: " + response.message);
    }
    break;
		
		
	case "admin_set_suspension_result":
		if (response.success) {
			alert(response.message);
		} else {
			alert("Suspension change failed: " + response.message);
		}
		break;
	
	case "admin_delete_account_result":
		if (response.success) {
			alert(response.message);
		} else {
			alert("Account deletion failed: " + response.message);
		}

		break;
case "account_suspended":
    alert(response.message);
    break;
		
		
case "account_role_updated":
    console.log("Your account role is now:", response.role);
    break;
    
    
        case "admin_error":

            message.textContent = response.message;
            break;


        case "error":

            message.textContent = response.message;
            break;


        default:
            console.log("Unknown response:", response);

    }

}


// DISPLAY STATISTICS
function displayStats(stats) {

    document.getElementById("totalAccounts").textContent =
        stats.totalAccounts;

    document.getElementById("totalPlayers").textContent =
        stats.totalPlayers;

    document.getElementById("totalAdmins").textContent =
        stats.totalAdmins;

}

// DISPLAY ACCOUNT LIST
function displayAccounts(accounts) {

    const accountList = document.getElementById("accountList");
    accountList.replaceChildren();

    accounts.forEach((account) => {

        const row = document.createElement("tr");

       const values = [
    account.id,
    account.username,
    account.email || "-",
    account.role,
    account.suspended === 1 ? "Suspended" : "Active",
    account.created_at,
    account.last_login || "Never"
];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // ROLE MANAGEMENT
        const actionCell = document.createElement("td");

        const roleSelect = document.createElement("select");

        ["player", "admin"].forEach((role) => {
            const option = document.createElement("option");
            option.value = role;
            option.textContent = role;
            roleSelect.appendChild(option);
        });

        roleSelect.value = account.role;

        const changeButton = document.createElement("button");
        changeButton.textContent = "Change Role";
		// SUSPEND / RESTORE BUTTON
const suspensionButton = document.createElement("button");

// DELETE ACCOUNT BUTTON
const deleteButton = document.createElement("button");

deleteButton.textContent = "Delete";
deleteButton.style.marginLeft = "5px";
deleteButton.disabled = account.id === adminAccountId;

if (deleteButton.disabled) {
    deleteButton.title = "You cannot delete your own account.";
}

deleteButton.addEventListener("click", () => {

    const confirmed = confirm(
        "PERMANENTLY DELETE account " + account.username +
        "?\n\nAll characters belonging to this account will also be deleted.\n\nThis action cannot be undone."
    );

    if (!confirmed) {
        return;
    }

    sendMessage({
        type: "admin_delete_account",
        accountId: account.id
    });

});

suspensionButton.textContent =
    account.suspended === 1 ? "Restore" : "Suspend";

suspensionButton.style.marginLeft = "5px";

suspensionButton.addEventListener("click", () => {

    const currentlySuspended = account.suspended === 1;
    const newSuspension = !currentlySuspended;

    const action = newSuspension ? "suspend" : "restore";

    const confirmed = confirm(
        "Are you sure you want to " + action +
        " the account " + account.username + "?"
    );

    if (!confirmed) {
        return;
    }

    sendMessage({
        type: "admin_set_suspension",
        accountId: account.id,
        suspended: newSuspension
    });

});
        changeButton.addEventListener("click", () => {

            const newRole = roleSelect.value;

            if (newRole === account.role) {
                alert("This account already has that role.");
                return;
            }

            const confirmed = confirm(
                "Change " + account.username +
                " from " + account.role +
                " to " + newRole + "?"
            );

            if (!confirmed) {
                roleSelect.value = account.role;
                return;
            }

            sendMessage({
                type: "admin_set_role",
                accountId: account.id,
                role: newRole
            });

        });
		actionCell.appendChild(roleSelect);
		actionCell.appendChild(changeButton);
		actionCell.appendChild(suspensionButton);
        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        accountList.appendChild(row);

    });
}

// LOGIN FORM
adminLoginForm.addEventListener("submit", (event) => {

    event.preventDefault();

    message.textContent = "Logging in...";

    sendMessage({

        type: "login",

        username: document.getElementById("username").value,

        password: document.getElementById("password").value

    });

    adminLoginForm.reset();

});


// PLAYER MANAGEMENT BUTTON
playersButton.addEventListener("click", () => {

    playerManagement.hidden = !playerManagement.hidden;

});


// LOGOUT
logoutButton.addEventListener("click", () => {

    authenticated = false;

    if (ws) {
        ws.close();
    }

});


// START
connect();
