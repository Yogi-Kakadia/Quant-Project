from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import PortfolioProblem, PortfolioOptimizationRun
from .serializers import PortfolioProblemSerializer, PortfolioOptimizationRunSerializer
from experiments.models import Experiment, AlgorithmRun
from algorithms.tasks import run_algorithm_task
from market_data.processors import FinancialProcessor

class PortfolioProblemViewSet(viewsets.ModelViewSet):
    queryset = PortfolioProblem.objects.all()
    serializer_class = PortfolioProblemSerializer

    @action(detail=True, methods=['post'])
    def optimize(self, request, pk=None):
        problem = self.get_object()
        algorithm_name = request.data.get('algorithm', 'HECO-PDE')
        config = request.data.get('config', {
            'pop_size': 100,
            'max_gen': 500,
        })

        if problem.universe.assets.count() < 2:
            return Response(
                {'error': 'Select a universe with at least two assets.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not problem.universe.covariance_matrices.exists():
            cov_obj = FinancialProcessor.process_universe(problem.universe)
            if not cov_obj:
                return Response(
                    {'error': 'Insufficient market price history for portfolio optimization.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        
        # 1. Create Experiment
        experiment = Experiment.objects.create(
            name=f"Optimization: {problem.name}",
            problem_name='Portfolio',
            problem_config={
                'universe_id': str(problem.universe.id),
                'objectives': problem.objectives,
                'constraints': problem.constraints,
                **problem.parameters
            },
        )
        
        # 2. Create Algorithm Run
        run = AlgorithmRun.objects.create(
            experiment=experiment,
            algorithm_name=algorithm_name,
            config=config,
            status='pending'
        )
        
        # 3. Create PortfolioOptimizationRun link
        PortfolioOptimizationRun.objects.create(
            problem=problem,
            experiment=experiment,
            algorithm_run=run,
            optimization_date=problem.universe.updated_at.date(),
            status='pending'
        )
        
        # 4. Trigger Celery Task
        task = run_algorithm_task.delay(str(run.id))
        run.celery_task_id = task.id
        run.save(update_fields=['celery_task_id'])
        
        return Response({
            'experiment_id': str(experiment.id),
            'run_id': str(run.id),
            'status': 'Optimization triggered'
        }, status=status.HTTP_201_CREATED)

class PortfolioOptimizationRunViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PortfolioOptimizationRun.objects.all()
    serializer_class = PortfolioOptimizationRunSerializer
