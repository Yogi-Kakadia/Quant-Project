from rest_framework import viewsets, status, pagination
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Experiment, AlgorithmRun, Generation, ComparisonReport
from .serializers import (
    ExperimentSerializer, ExperimentCreateSerializer,
    AlgorithmRunSerializer, AlgorithmRunListSerializer,
    GenerationSerializer, ComparisonReportSerializer,
)
from algorithms.core.metrics import (
    wilcoxon_rank_sum_test, compute_coverage
)
import numpy as np


class ExperimentViewSet(viewsets.ModelViewSet):
    queryset = Experiment.objects.prefetch_related('runs').all()
    pagination_class = pagination.PageNumberPagination

    def get_serializer_class(self):
        if self.action == 'create':
            return ExperimentCreateSerializer
        return ExperimentSerializer

    @action(detail=True, methods=['post'])
    def add_run(self, request, pk=None):
        """Add an algorithm run to an experiment and start it via Celery."""
        from algorithms.tasks import run_algorithm_task
        experiment = self.get_object()

        algorithm_name = request.data.get('algorithm_name')
        config = request.data.get('config', {})

        if not algorithm_name:
            return Response({'error': 'algorithm_name is required'},
                            status=status.HTTP_400_BAD_REQUEST)

        run = AlgorithmRun.objects.create(
            experiment=experiment,
            algorithm_name=algorithm_name,
            config=config,
            status='pending',
        )

        # Dispatch Celery task
        task = run_algorithm_task.delay(str(run.id))
        run.celery_task_id = task.id
        run.save(update_fields=['celery_task_id'])

        # Mark experiment as running
        if experiment.status == 'created':
            experiment.status = 'running'
            experiment.save(update_fields=['status'])

        return Response(AlgorithmRunListSerializer(run).data,
                        status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def compare(self, request, pk=None):
        """Run statistical comparison between all completed runs."""
        experiment = self.get_object()
        completed_runs = experiment.runs.filter(status='completed')

        if completed_runs.count() < 2:
            return Response(
                {'error': 'Need at least 2 completed runs to compare'},
                status=status.HTTP_400_BAD_REQUEST
            )

        report_data = self._build_comparison_report(completed_runs)
        report = ComparisonReport.objects.create(
            experiment=experiment,
            name=f"Comparison - {timezone.now().strftime('%Y-%m-%d %H:%M')}",
            report_data=report_data,
        )
        return Response(ComparisonReportSerializer(report).data)

    def _build_comparison_report(self, runs):
        """Build pairwise Wilcoxon tests and ranking."""
        run_list = list(runs)
        n = len(run_list)
        report = {
            'algorithms': [r.algorithm_name for r in run_list],
            'metrics': {},
            'pairwise_tests': {},
            'rankings': {},
        }

        # Collect metric histories per run
        for metric in ['hypervolume', 'igd', 'igd_plus', 'gd', 'spread']:
            values = {}
            for run in run_list:
                gens = run.generations.order_by('generation_number')
                vals = [getattr(g, metric) for g in gens
                        if getattr(g, metric) is not None]
                if vals:
                    values[run.algorithm_name] = vals

            report['metrics'][metric] = {
                alg: {
                    'mean': float(np.mean(v)),
                    'std': float(np.std(v)),
                    'final': float(v[-1]),
                    'best': float(np.min(v) if metric in ['igd', 'gd', 'spread'] else np.max(v)),
                }
                for alg, v in values.items()
            }

            # Pairwise Wilcoxon tests
            alg_names = list(values.keys())
            tests = {}
            for i in range(n):
                for j in range(i + 1, n):
                    a1, a2 = alg_names[i], alg_names[j]
                    if a1 in values and a2 in values:
                        key = f"{a1}_vs_{a2}"
                        tests[key] = wilcoxon_rank_sum_test(values[a1], values[a2])
            report['pairwise_tests'][metric] = tests

        # Pareto front coverage
        coverage = {}
        for run in run_list:
            if run.final_pareto_front:
                coverage[run.algorithm_name] = np.array([
                    p['f'] for p in run.final_pareto_front
                ])
        if len(coverage) >= 2:
            algs = list(coverage.keys())
            cov_matrix = {}
            for i, a in enumerate(algs):
                for j, b in enumerate(algs):
                    if i != j:
                        cov_matrix[f"C({a},{b})"] = float(
                            compute_coverage(coverage[a], coverage[b])
                        )
            report['coverage'] = cov_matrix

        return report

    @action(detail=True, methods=['get'])
    def convergence_data(self, request, pk=None):
        """Get per-generation metric data for all runs in an experiment."""
        experiment = self.get_object()
        data = {}
        for run in experiment.runs.filter(status__in=['completed', 'running']):
            gens = run.generations.order_by('generation_number')
            data[run.algorithm_name] = {
                'run_id': str(run.id),
                'generations': list(gens.values(
                    'generation_number', 'hypervolume', 'igd', 'igd_plus', 'gd',
                    'spread', 'n_pareto', 'n_feasible', 'avg_violation',
                )),
            }
        return Response(data)


class AlgorithmRunViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AlgorithmRun.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return AlgorithmRunListSerializer
        return AlgorithmRunSerializer

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        run = self.get_object()
        if run.status not in ('pending', 'running'):
            return Response({'error': 'Run cannot be cancelled'},
                            status=status.HTTP_400_BAD_REQUEST)
        from celery.app.control import Control
        from pca_de.celery import app as celery_app
        celery_app.control.revoke(run.celery_task_id, terminate=True)
        run.status = 'cancelled'
        run.save(update_fields=['status'])
        return Response({'status': 'cancelled'})

    @action(detail=True, methods=['get'])
    def pareto_animation(self, request, pk=None):
        """Return Pareto fronts at every stored generation for animation."""
        run = self.get_object()
        frames = []
        for gen in run.generations.order_by('generation_number'):
            frames.append({
                'generation': gen.generation_number,
                'pareto_front': gen.pareto_front,
                'hypervolume': gen.hypervolume,
                'igd': gen.igd,
                'igd_plus': gen.igd_plus,
                'gd': gen.gd,
                'spread': gen.spread,
                'n_pareto': gen.n_pareto,
                'n_feasible': gen.n_feasible,
            })
        return Response({'run_id': str(run.id), 'frames': frames})

    @action(detail=True, methods=['get'])
    def pca_analysis(self, request, pk=None):
        """Return PCA information across generations."""
        run = self.get_object()
        data = list(run.generations.filter(
            pca_explained_variance__isnull=False
        ).order_by('generation_number').values(
            'generation_number', 'pca_explained_variance', 'pca_n_components'
        ))
        return Response({'run_id': str(run.id), 'pca_data': data})


class GenerationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = GenerationSerializer

    def get_queryset(self):
        run_id = self.kwargs.get('run_pk') or self.request.query_params.get('run')
        qs = Generation.objects.all()
        if run_id:
            qs = qs.filter(run_id=run_id)
        return qs.order_by('generation_number')


class ComparisonReportViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ComparisonReport.objects.all()
    serializer_class = ComparisonReportSerializer
