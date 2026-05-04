"""
Database models for experiment management.
Experiments → Runs → Generations → snapshots stored as JSON.
"""
from django.db import models
import uuid


class Experiment(models.Model):
    """
    Top-level experiment: one problem + one or more algorithm runs.
    Users can compare algorithms on the same problem.
    """
    STATUS_CHOICES = [
        ('created', 'Created'),
        ('running', 'Running'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    problem_name = models.CharField(max_length=100)
    problem_config = models.JSONField(default=dict)    # e.g., n_objectives, k
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='created')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.problem_name})"


class AlgorithmRun(models.Model):
    """
    A single run of one algorithm on one problem within an experiment.
    Tracks all generations and final results.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('running', 'Running'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment = models.ForeignKey(Experiment, related_name='runs',
                                   on_delete=models.CASCADE)
    algorithm_name = models.CharField(max_length=50)
    config = models.JSONField(default=dict)    # pop_size, max_gen, F, CR, etc.
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending',db_index=True)
    celery_task_id = models.CharField(max_length=255, blank=True,db_index=True)

    # Final results (populated on completion)
    final_hypervolume = models.FloatField(null=True, blank=True)
    final_igd = models.FloatField(null=True, blank=True)
    final_igd_plus = models.FloatField(null=True, blank=True)
    final_gd = models.FloatField(null=True, blank=True)
    final_spread = models.FloatField(null=True, blank=True)
    final_n_pareto = models.IntegerField(null=True, blank=True)
    final_pareto_front = models.JSONField(null=True, blank=True)  # [{f:[...], x:[...]}]
    final_population = models.JSONField(null=True, blank=True)

    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.algorithm_name} on {self.experiment.problem_name}"

    @property
    def duration_seconds(self):
        if self.started_at and self.completed_at:
            return (self.completed_at - self.started_at).total_seconds()
        return None


class Generation(models.Model):
    """
    Snapshot of one generation within a run.
    Stores metrics and optionally the full population/Pareto front.
    """
    run = models.ForeignKey(AlgorithmRun, related_name='generations',
                            on_delete=models.CASCADE)
    generation_number = models.IntegerField()

    # Per-generation metrics
    hypervolume = models.FloatField(null=True, blank=True)
    igd = models.FloatField(null=True, blank=True)
    igd_plus = models.FloatField(null=True, blank=True)
    gd = models.FloatField(null=True, blank=True)
    spread = models.FloatField(null=True, blank=True)
    spacing = models.FloatField(null=True, blank=True)
    n_pareto = models.IntegerField(default=0)
    n_feasible = models.IntegerField(default=0)
    avg_violation = models.FloatField(default=0.0)

    # PCA info
    pca_explained_variance = models.JSONField(null=True, blank=True)
    pca_n_components = models.IntegerField(null=True, blank=True)

    # Store pareto_front and population for key generations (every 10th + last)
    pareto_front = models.JSONField(null=True, blank=True)
    population_sample = models.JSONField(null=True, blank=True)  # sampled for storage

    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['generation_number']
        unique_together = ['run', 'generation_number']
        indexes = [
            models.Index(fields=['run', 'generation_number']),
            models.Index(fields=['run', '-generation_number']),
        ]

    def __str__(self):
        return f"Gen {self.generation_number} of {self.run}"


class ComparisonReport(models.Model):
    """Statistical comparison between multiple runs on the same problem."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    experiment = models.ForeignKey(Experiment, related_name='comparison_reports',
                                   on_delete=models.CASCADE)
    name = models.CharField(max_length=255, default='Comparison Report')
    report_data = models.JSONField(default=dict)   # wilcoxon results, rankings
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
