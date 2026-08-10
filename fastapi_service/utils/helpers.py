import numpy as np

def calculate_weighted_average(values: list, weights: list) -> float:
    """Calculates weighted average using numpy."""
    try:
        return float(np.average(values, weights=weights))
    except Exception:
        # Fallback to standard Python in case of mismatch
        return sum(v * w for v, w in zip(values, weights)) / sum(weights)
