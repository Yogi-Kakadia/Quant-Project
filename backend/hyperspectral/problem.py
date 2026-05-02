import numpy as np
from sklearn.svm import SVC
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from problems.benchmark.base import Problem

class BandSelectionProblem(Problem):
    """
    Multiobjective Hyperspectral Band Selection Problem (Wrapper Approach).
    Based on Dr. Manoj Thakur's Research.
    
    Objectives:
    1. Maximize Classification Accuracy (Minimize 1 - Accuracy)
    2. Minimize Number of Selected Bands (Sparsity)
    """

    def __init__(self, X, y, classifier='svm', test_size=0.7):
        """
        X: (n_samples, n_bands) hyperspectral data
        y: (n_samples,) ground truth labels
        """
        self.X = X
        self.y = y
        self.n_variables = X.shape[1] # Number of bands
        self.n_objectives = 2
        self.classifier_type = classifier
        self.test_size = test_size
        
        # Continuous DE optimizes weights [0, 1] for each band
        self.name = "Hyperspectral Band Selection"
        self.description = f"Wrapper-based selection from {self.n_variables} bands."

    @property
    def bounds(self):
        return np.zeros(self.n_variables), np.ones(self.n_variables)

    def objectives(self, x: np.ndarray) -> np.ndarray:
        """
        x: Importance weights for each band.
        We select bands where weight > 0.5 (or top-k).
        """
        # 1. Binary Mapping
        selected_indices = np.where(x > 0.5)[0]
        
        # Penalty if no bands are selected
        if len(selected_indices) == 0:
            return np.array([1.0, 1.0]) 

        # 2. Extract subset
        X_sub = self.X[:, selected_indices]
        
        # 3. Train Wrapper Classifier (Fast sampling for evaluation)
        # Use a subset of data for speed during optimization
        try:
            X_train, X_test, y_train, y_test = train_test_split(
                X_sub, self.y, test_size=self.test_size, stratify=self.y, random_state=42
            )
            
            clf = SVC(kernel='linear', C=1.0) if self.classifier_type == 'svm' else None
            clf.fit(X_train, y_train)
            y_pred = clf.predict(X_test)
            acc = accuracy_score(y_test, y_pred)
        except Exception:
            acc = 0.0

        # Objective 1: Error Rate (Minimize)
        f1 = 1.0 - acc
        
        # Objective 2: Selected Band Ratio (Minimize)
        f2 = len(selected_indices) / self.n_variables
        
        return np.array([f1, f2])

    def constraints(self, x: np.ndarray) -> np.ndarray:
        # Optional: Constraint on minimum number of bands (e.g. at least 3)
        n_selected = np.sum(x > 0.5)
        g1 = 3 - n_selected # Must be <= 0, so n_selected >= 3
        return np.array([g1])
