import numpy as np
from sklearn.datasets import make_classification
from .models import HyperspectralDataset

class HyperspectralLoader:
    """Utility to load and generate hyperspectral datasets."""

    @staticmethod
    def get_synthetic_dataset(name="Indian Pines (Synthetic)"):
        """Generate a synthetic HSI dataset for testing."""
        # Indian Pines has 224 bands, we'll simulate 50 for speed
        n_bands = 50
        n_samples = 500
        n_classes = 4
        
        X, y = make_classification(
            n_samples=n_samples, 
            n_features=n_bands, 
            n_informative=10, 
            n_classes=n_classes, 
            random_state=42
        )
        
        # Create DB record if not exists
        dataset, _ = HyperspectralDataset.objects.get_or_create(
            name=name,
            defaults={
                'n_bands': n_bands,
                'n_classes': n_classes,
                'image_shape': "145x145",
                'description': "Synthetic surrogate for Indian Pines hyperspectral dataset."
            }
        )
        
        return X, y, dataset

    @staticmethod
    def compute_spectral_signatures(X):
        """Compute mean spectral signature for the dataset."""
        return np.mean(X, axis=0).tolist()
