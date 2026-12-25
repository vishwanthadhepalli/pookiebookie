"""The maths for right-triangle drawings. The model gives what is known; code works out the rest."""
import math

SIDES = ("base", "height", "slant")


def idea(direction) -> dict:
    """A picture of the angle alone, with no numbers to read."""
    return {**solve({"angle": 35, "known": "base", "value": 10, "find": "height", "direction": direction}),
            "concept": True}


def solve(spec) -> dict | None:
    """{angle, known: side, value, find: side} -> all three sides, or None if it isn't usable."""
    if isinstance(spec, dict) and spec.get("concept") is True:
        return idea(spec.get("direction"))
    try:
        angle, value = float(spec["angle"]), float(spec["value"])
        known, find = spec["known"], spec["find"]
    except (KeyError, TypeError, ValueError):
        return None
    if not (5 <= angle <= 85 and 0 < value < 1_000_000 and known in SIDES and find in SIDES and known != find):
        return None
    a = math.radians(angle)
    ratio = {"base": math.cos(a), "height": math.sin(a), "slant": 1.0}  # sides of a slant-1 triangle
    sides = {side: round(value * ratio[side] / ratio[known], 2) for side in SIDES}
    return {"angle": angle, "known": known, "find": find, **sides,
            "depression": spec.get("direction") == "depression"}
