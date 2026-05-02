from django.contrib import admin
from .models import HyperspectralDataset, BandSelectionRun

@admin.register(HyperspectralDataset)
class HyperspectralDatasetAdmin(admin.ModelAdmin):
    list_display = ('name', 'n_bands', 'n_classes', 'image_shape', 'created_at')
    search_fields = ('name',)

@admin.register(BandSelectionRun)
class BandSelectionRunAdmin(admin.ModelAdmin):
    list_display = ('dataset', 'classifier_used', 'accuracy', 'kappa', 'created_at')
    list_filter = ('classifier_used',)
