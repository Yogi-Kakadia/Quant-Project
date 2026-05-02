import uuid
from django.db import models

class HyperspectralDataset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100) # e.g., Indian Pines, Pavia University
    description = models.TextField(null=True, blank=True)
    n_bands = models.IntegerField()
    n_classes = models.IntegerField()
    image_shape = models.CharField(max_length=50) # e.g., "145x145"
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

class BandSelectionRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    dataset = models.ForeignKey(HyperspectralDataset, on_delete=models.CASCADE)
    experiment = models.ForeignKey('experiments.Experiment', on_delete=models.SET_NULL, null=True)
    algorithm_run = models.ForeignKey('experiments.AlgorithmRun', on_delete=models.SET_NULL, null=True)
    
    classifier_used = models.CharField(max_length=50, default='SVM') # SVM, KNN, RF
    selected_bands = models.JSONField() # List of band indices
    accuracy = models.DecimalField(max_digits=6, decimal_places=4)
    kappa = models.DecimalField(max_digits=6, decimal_places=4, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
