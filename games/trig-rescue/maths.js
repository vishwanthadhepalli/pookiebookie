// All numbers in the game come from here. Angles are in degrees.
(function (root) {
  const rad = (d) => (d * Math.PI) / 180;

  // Ladder reaching `height` metres at `angle` to the ground.
  const ladderLength = (height, angle) => height / Math.sin(rad(angle));

  // Car driving towards a tower: seen at depression `a1`, then `a2` after `seconds`.
  // Returns the seconds still needed to reach the foot of the tower.
  function timeToTower(a1, a2, seconds) {
    const d1 = 1 / Math.tan(rad(a1)); // distances for a tower of height 1
    const d2 = 1 / Math.tan(rad(a2));
    return (seconds * d2) / (d1 - d2);
  }

  const api = { rad, ladderLength, timeToTower };
  if (typeof module !== "undefined") module.exports = api;
  else root.Maths = api;
})(this);
