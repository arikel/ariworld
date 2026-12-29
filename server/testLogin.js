const accountManager = require("./accountManager");

async function test() {

    // Correct credentials
    const result1 = await accountManager.login(
        "testplayer",
        "mypassword123"
    );

    console.log("Correct password:", result1);


    // Incorrect password
    const result2 = await accountManager.login(
        "testplayer",
        "wrongpassword"
    );

    console.log("Wrong password:", result2);


    // Unknown username
    const result3 = await accountManager.login(
        "unknownplayer",
        "mypassword123"
    );

    console.log("Unknown user:", result3);

}

test();
