const accountManager = require("./accountManager");

async function test() {

    const result = await accountManager.register(
        "testplayer",
        "mypassword123",
        "test@example.com"
    );

    console.log(result);

}

test();
