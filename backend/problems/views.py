from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from problems.benchmark import ALL_PROBLEMS, PROBLEM_CATEGORIES, get_problem
import numpy as np


class ProblemListView(APIView):
    """List all available benchmark problems with metadata."""

    def get(self, request):
        data = []
        for name, cls in ALL_PROBLEMS.items():
            instance = cls() if not hasattr(cls, '__init__') else cls.__new__(cls)
            try:
                instance = cls()
            except Exception:
                continue
            category = next(
                (cat for cat, names in PROBLEM_CATEGORIES.items() if name in names),
                'Other'
            )
            lb, ub = instance.bounds
            data.append({
                'name': instance.name,
                'description': instance.description,
                'category': category,
                'n_variables': instance.n_variables,
                'n_objectives': instance.n_objectives,
                'n_constraints': instance.n_constraints,
                'bounds': {'lower': lb.tolist(), 'upper': ub.tolist()},
                'reference_point': instance.reference_point,
                'has_true_pareto': instance.true_pareto_front() is not None,
            })
        return Response({'problems': data, 'categories': PROBLEM_CATEGORIES})


class ProblemDetailView(APIView):
    """Get detailed info about one problem including true Pareto front."""

    def get(self, request, name):
        try:
            problem = get_problem(name)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)

        lb, ub = problem.bounds
        true_pf = problem.true_pareto_front()

        return Response({
            'name': problem.name,
            'description': problem.description,
            'n_variables': problem.n_variables,
            'n_objectives': problem.n_objectives,
            'n_constraints': problem.n_constraints,
            'bounds': {'lower': lb.tolist(), 'upper': ub.tolist()},
            'reference_point': problem.reference_point,
            'true_pareto_front': true_pf.tolist() if true_pf is not None else None,
        })


class ProblemEvaluateView(APIView):
    """Evaluate a single solution on a problem (for interactive exploration)."""

    def post(self, request, name):
        try:
            problem = get_problem(name)
        except ValueError as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)

        x = request.data.get('x')
        if x is None:
            return Response({'error': 'x (decision variables) required'},
                            status=status.HTTP_400_BAD_REQUEST)

        x_arr = np.array(x, dtype=float)
        lb, ub = problem.bounds
        if len(x_arr) != problem.n_variables:
            return Response(
                {'error': f'Expected {problem.n_variables} variables, got {len(x_arr)}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        f = problem.objectives(x_arr)
        g = problem.constraints(x_arr)
        total_v = float(np.sum(np.maximum(g, 0)))

        return Response({
            'x': x_arr.tolist(),
            'f': f.tolist(),
            'g': g.tolist() if len(g) > 0 else [],
            'feasible': total_v <= 1e-10,
            'total_violation': total_v,
        })
