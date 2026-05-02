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
    if name == 'Portfolio':
        from portfolio.problems import PortfolioOptimizationProblem
        from market_data.models import MarketUniverse
        
        universe_id = kwargs.pop('universe_id', None)
        if not universe_id:
            raise ValueError("Portfolio problem requires universe_id in config.")
        
        universe = MarketUniverse.objects.get(id=universe_id)
        objectives = kwargs.pop('objectives', [])
        constraints = kwargs.pop('constraints', [])
        return PortfolioOptimizationProblem(universe, objectives, constraints, params=kwargs)

    if name == 'BandSelection':
        from hyperspectral.problem import BandSelectionProblem
        from hyperspectral.data_loader import HyperspectralLoader
        X, y, dataset = HyperspectralLoader.get_synthetic_dataset()
        return BandSelectionProblem(X, y, classifier=kwargs.get('classifier', 'svm'))

    if name not in ALL_PROBLEMS:
        raise ValueError(f"Unknown problem: {name}. Available: {list(ALL_PROBLEMS.keys())}")
    cls = ALL_PROBLEMS[name]
    return cls(**kwargs) if kwargs else cls()