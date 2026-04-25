from rest_framework.views import APIView
from rest_framework.response import Response
from algorithms.core.pca_de import ALGORITHM_REGISTRY
from algorithms.core.nsga2 import NSGA2


ALL_ALGORITHMS = {
    **ALGORITHM_REGISTRY,
    'NSGA-II': NSGA2,
}

ALGORITHM_INFO = {
    'PMODE': {
        'name': 'PMODE',
        'full_name': 'PCA-enhanced Multi-Objective Differential Evolution',
        'category': 'PCA-DE Family',
        'description': (
            'Dominance-based MOEA combining DE/rand/1 mutation with PCA-projection operator. '
            'Uses NSGA-II style selection. Ranked among top performers on CEC 2018.'
        ),
        'paper': 'Huang et al. (2019) Swarm and Evolutionary Computation',
        'params': {
            'pop_size': {'default': 100, 'type': 'int', 'min': 20, 'max': 500, 'description': 'Population size'},
            'max_gen': {'default': 200, 'type': 'int', 'min': 50, 'max': 2000, 'description': 'Max generations'},
            'F': {'default': 0.5, 'type': 'float', 'min': 0.1, 'max': 1.0, 'description': 'DE scaling factor'},
            'CR': {'default': 0.9, 'type': 'float', 'min': 0.0, 'max': 1.0, 'description': 'Crossover rate'},
            'pca_interval': {'default': 5, 'type': 'int', 'min': 1, 'max': 50, 'description': 'PCA refit interval (generations)'},
            'pca_components': {'default': 0, 'type': 'int', 'min': 0, 'max': 50, 'description': 'PCA components (0=auto)'},
            'seed': {'default': None, 'type': 'int', 'min': 0, 'max': 999999, 'description': 'Random seed'},
        },
    },
    'HECO-PDE': {
        'name': 'HECO-PDE',
        'full_name': 'Hybrid Evolutionary Constrained Optimization with PCA-DE',
        'category': 'PCA-DE Family',
        'description': (
            'Decomposition-based MOEA with Tchebycheff scalarization, PCA-projection '
            'mutation, external archive, and epsilon-constraint handling. '
            'Ranked #1 on all dimensions at CEC 2018.'
        ),
        'paper': 'Huang et al. (2019) Swarm and Evolutionary Computation',
        'params': {
            'pop_size': {'default': 100, 'type': 'int', 'min': 20, 'max': 500, 'description': 'Population size / subproblems'},
            'max_gen': {'default': 200, 'type': 'int', 'min': 50, 'max': 2000, 'description': 'Max generations'},
            'F': {'default': 0.5, 'type': 'float', 'min': 0.1, 'max': 1.0, 'description': 'DE scaling factor'},
            'CR': {'default': 0.9, 'type': 'float', 'min': 0.0, 'max': 1.0, 'description': 'Crossover rate'},
            'pca_interval': {'default': 5, 'type': 'int', 'min': 1, 'max': 50, 'description': 'PCA refit interval'},
            'n_neighbors': {'default': 10, 'type': 'int', 'min': 2, 'max': 30, 'description': 'Neighborhood size'},
            'archive_size': {'default': 100, 'type': 'int', 'min': 20, 'max': 500, 'description': 'External archive size'},
            'epsilon_0': {'default': 0.0001, 'type': 'float', 'min': 0.0, 'max': 0.1, 'description': 'Initial epsilon for relaxation'},
            'seed': {'default': None, 'type': 'int', 'min': 0, 'max': 999999, 'description': 'Random seed'},
        },
    },
    'MODE': {
        'name': 'MODE',
        'full_name': 'Standard Multi-Objective Differential Evolution (Baseline)',
        'category': 'Baseline',
        'description': 'Standard MODE without PCA enhancement. Use as baseline to see the benefit of PCA-projection.',
        'paper': 'Xue et al. (2003)',
        'params': {
            'pop_size': {'default': 100, 'type': 'int', 'min': 20, 'max': 500},
            'max_gen': {'default': 200, 'type': 'int', 'min': 50, 'max': 2000},
            'F': {'default': 0.5, 'type': 'float', 'min': 0.1, 'max': 1.0},
            'CR': {'default': 0.9, 'type': 'float', 'min': 0.0, 'max': 1.0},
        },
    },
    'NSGA-II': {
        'name': 'NSGA-II',
        'full_name': 'Non-dominated Sorting Genetic Algorithm II',
        'category': 'Baseline',
        'description': 'Classic NSGA-II with SBX crossover and polynomial mutation. Standard EA reference.',
        'paper': 'Deb et al. (2002) IEEE TEVC',
        'params': {
            'pop_size': {'default': 100, 'type': 'int', 'min': 20, 'max': 500},
            'max_gen': {'default': 200, 'type': 'int', 'min': 50, 'max': 2000},
        },
    },
}


class AlgorithmListView(APIView):
    def get(self, request):
        return Response({'algorithms': list(ALGORITHM_INFO.values())})


class AlgorithmDetailView(APIView):
    def get(self, request, name):
        if name not in ALGORITHM_INFO:
            return Response({'error': f'Unknown algorithm: {name}'}, status=404)
        return Response(ALGORITHM_INFO[name])
