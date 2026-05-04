import numpy as np
from sklearn.svm import SVC
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from sklearn.feature_selection import f_classif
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
        self.n_constraints = 1
        self.reference_point = [1.05, 1.05]
        self.classifier_type = classifier
        self.test_size = test_size
        self._reference_front_cache = None

        indices = np.arange(len(self.y))
        self._train_idx, self._test_idx = train_test_split(
            indices,
            test_size=self.test_size,
            stratify=self.y,
            random_state=42,
        )
        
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
            clf = SVC(kernel='linear', C=1.0) if self.classifier_type == 'svm' else None
            if clf is None:
                raise ValueError(f"Unsupported classifier: {self.classifier_type}")

            clf.fit(X_sub[self._train_idx], self.y[self._train_idx])
            y_pred = clf.predict(X_sub[self._test_idx])
            acc = accuracy_score(self.y[self._test_idx], y_pred)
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

    def reference_pareto_front(self, n_points=1000):
        """
        Cached empirical reference front for IGD on HSI band selection.

        The real Indian Pines band-selection Pareto front is not analytical.
        We approximate a stable reference by ranking bands with a univariate
        class-separation score, evaluating top-k subsets, then keeping the
        non-dominated objective pairs.
        """
        if self._reference_front_cache is not None:
            return self._reference_front_cache

        try:
            scores, _ = f_classif(self.X, self.y)
            scores = np.nan_to_num(scores, nan=0.0, posinf=0.0, neginf=0.0)
            ranked = np.argsort(scores)[::-1]
        except Exception:
            ranked = np.arange(self.n_variables)

        fronts = []
        min_k = 3
        max_k = self.n_variables
        if max_k < min_k:
            self._reference_front_cache = None
            return None

        candidate_ks = np.arange(min_k, max_k + 1)
        if len(candidate_ks) > n_points:
            idx = np.linspace(0, len(candidate_ks) - 1, n_points, dtype=int)
            candidate_ks = candidate_ks[idx]

        for k in candidate_ks:
            x = np.zeros(self.n_variables)
            x[ranked[:k]] = 1.0
            fronts.append(self.objectives(x))

        front = np.array(fronts, dtype=float)
        keep = []
        for i, p in enumerate(front):
            dominated = False
            for j, q in enumerate(front):
                if i == j:
                    continue
                if np.all(q <= p) and np.any(q < p):
                    dominated = True
                    break
            if not dominated:
                keep.append(i)

        ref = front[keep] if keep else front
        _, unique_idx = np.unique(np.round(ref, decimals=12), axis=0, return_index=True)
        self._reference_front_cache = ref[np.sort(unique_idx)]
        return self._reference_front_cache
