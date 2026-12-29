import Database from "better-sqlite3";
import { caseFold } from "unicode-case-folding";

const db = new Database("game.db", { readonly: true });

const characters = db.prepare(
    "SELECT id, name FROM characters ORDER BY id"
).all();

const seen = new Map();
const duplicates = [];

for (const character of characters) {
    const key = caseFold(
        character.name.normalize("NFKC")
    ).normalize("NFKC");

    if (seen.has(key)) {
        duplicates.push({
            key,
            first: seen.get(key),
            duplicate: character
        });
    } else {
        seen.set(key, character);
    }
}

console.log("Characters checked:", characters.length);
console.log("Collisions found:", duplicates.length);

if (duplicates.length > 0) {
    console.log(JSON.stringify(duplicates, null, 2));
}

db.close();
