from django.contrib import admin
from .models import Experiment, AlgorithmRun, Generation, ComparisonReport


@admin.register(Experiment)
class ExperimentAdmin(admin.ModelAdmin):
    list_display = ['name', 'problem_name', 'status', 'created_at']
    list_filter = ['status', 'problem_name']
    search_fields = ['name', 'description']


@admin.register(AlgorithmRun)
class AlgorithmRunAdmin(admin.ModelAdmin):
    list_display = ['algorithm_name', 'experiment', 'status', 'final_hypervolume', 'created_at']
    list_filter = ['status', 'algorithm_name']


@admin.register(Generation)
class GenerationAdmin(admin.ModelAdmin):
    list_display = ['run', 'generation_number', 'hypervolume', 'n_pareto', 'n_feasible']
    list_filter = ['run__algorithm_name']


@admin.register(ComparisonReport)
class ComparisonReportAdmin(admin.ModelAdmin):
    list_display = ['name', 'experiment', 'created_at']
