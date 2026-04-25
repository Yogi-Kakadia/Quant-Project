from .zdt import ZDT_PROBLEMS
from .dtlz import DTLZ_PROBLEMS
from .cec2017 import CEC2017_PROBLEMS
from .engineering import ENGINEERING_PROBLEMS

ALL_PROBLEMS = {
    **ZDT_PROBLEMS,
    **DTLZ_PROBLEMS,
    **CEC2017_PROBLEMS,
    **ENGINEERING_PROBLEMS,
}

PROBLEM_CATEGORIES = {
    'ZDT': list(ZDT_PROBLEMS.keys()),
    'DTLZ': list(DTLZ_PROBLEMS.keys()),
    'CEC2017': list(CEC2017_PROBLEMS.keys()),
    'Engineering': list(ENGINEERING_PROBLEMS.keys()),
}


def get_problem(name: str, **kwargs):
    if name not in ALL_PROBLEMS:
        raise ValueError(f"Unknown problem: {name}. Available: {list(ALL_PROBLEMS.keys())}")
    cls = ALL_PROBLEMS[name]
    return cls(**kwargs) if kwargs else cls()