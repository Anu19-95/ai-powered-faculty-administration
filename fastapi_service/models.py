# Heuristic Models and Helper Classes for Faculty Intelligence
from typing import Dict, List, Any

class WorkloadWeights:
    THEORY_WEIGHT = 1.2
    LAB_WEIGHT = 0.8
    RESEARCH_WEIGHT = 1.0
    ADMIN_WEIGHT = 1.5

class BurnoutThresholds:
    LOW = 30
    MEDIUM = 55
    HIGH = 75
    CRITICAL = 90
