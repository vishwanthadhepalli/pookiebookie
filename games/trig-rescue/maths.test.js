const test = require("node:test");
const assert = require("node:assert");
const { ladderLength, timeToTower } = require("./maths.js");

const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

test("NCERT example 2: ladder to 3.7 m at 60 degrees", () => close(ladderLength(3.7, 60), 4.27));
test("NCERT exercise 9.1 Q15: car goes 30 to 60 degrees in 6 s", () => close(timeToTower(30, 60, 6), 3));
