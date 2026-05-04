from rest_framework import serializers
from .models import Experiment, AlgorithmRun, Generation, ComparisonReport


class GenerationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Generation
        fields = [
            'id', 'generation_number', 'hypervolume', 'igd', 'igd_plus', 'gd', 'spread',
            'spacing', 'n_pareto', 'n_feasible', 'avg_violation',
            'pca_explained_variance', 'pca_n_components',
            'pareto_front', 'timestamp',
        ]


class AlgorithmRunSerializer(serializers.ModelSerializer):
    duration_seconds = serializers.ReadOnlyField()

    class Meta:
        model = AlgorithmRun
        fields = [
            'id', 'experiment', 'algorithm_name', 'config', 'status',
            'celery_task_id', 'final_hypervolume', 'final_igd', 'final_igd_plus', 'final_gd',
            'final_spread', 'final_n_pareto', 'final_pareto_front',
            'final_population', 'started_at', 'completed_at', 'error_message',
            'created_at', 'duration_seconds',
        ]
        read_only_fields = [
            'status', 'celery_task_id', 'final_hypervolume', 'final_igd', 'final_igd_plus',
            'final_gd', 'final_spread', 'final_n_pareto', 'final_pareto_front',
            'started_at', 'completed_at', 'error_message',
        ]


class AlgorithmRunListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for listing runs (no generations)."""
    duration_seconds = serializers.ReadOnlyField()

    class Meta:
        model = AlgorithmRun
        fields = [
            'id', 'algorithm_name', 'config', 'status',
            'final_hypervolume', 'final_igd', 'final_igd_plus', 'final_gd', 'final_spread',
            'final_n_pareto', 'final_pareto_front',
            'started_at', 'completed_at', 'created_at',
            'duration_seconds',
        ]


class ExperimentSerializer(serializers.ModelSerializer):
    runs = AlgorithmRunListSerializer(many=True, read_only=True)
    run_count = serializers.SerializerMethodField()

    class Meta:
        model = Experiment
        fields = [
            'id', 'name', 'description', 'problem_name', 'problem_config',
            'status', 'created_at', 'updated_at', 'runs', 'run_count',
        ]

    def get_run_count(self, obj):
        return len(obj.runs.all())


class ExperimentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Experiment
        fields = ['id', 'name', 'description', 'problem_name', 'problem_config']
        read_only_fields = ['id']


class ComparisonReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComparisonReport
        fields = ['id', 'experiment', 'name', 'report_data', 'created_at']
