import uuid
from django.db import models
from experiments.models import Experiment

class AnalyticsPerformanceProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment = models.ForeignKey(Experiment, on_delete=models.CASCADE, related_name='performance_profiles')
    metric_name = models.CharField(max_length=50)
    profile_data = models.JSONField()   # {algorithms: [], tau_values: [], rho_values: {alg: []}}
    created_at = models.DateTimeField(auto_now_add=True)

class AnalyticsEAFFunction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    algorithm_run_ids = models.JSONField() # List of UUIDs
    attainment_levels = models.JSONField(default=list) # [10, 25, 50, 75, 90]
    eaf_data = models.JSONField()        # {level: [{f1, f2}, ...]}
    created_at = models.DateTimeField(auto_now_add=True)

class AnalyticsFriedmanRanking(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment_ids = models.JSONField() # List of UUIDs
    metric_name = models.CharField(max_length=50)
    rankings = models.JSONField()        # {algorithm: {rank, avg_rank, p_value}}
    friedman_statistic = models.DecimalField(max_digits=10, decimal_places=4)
    p_value = models.DecimalField(max_digits=10, decimal_places=6)
    post_hoc_results = models.JSONField(null=True, blank=True) # Holm-corrected pairwise comparisons
    created_at = models.DateTimeField(auto_now_add=True)
