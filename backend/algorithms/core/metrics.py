"""
Performance metrics for multi-objective optimization.
  - Hypervolume (HV)
  - Inverted Generational Distance (IGD)
  - Generational Distance (GD)
  - Spread / Delta metric
  - Spacing
  - Coverage (C-metric)
  - Statistical tests (Wilcoxon rank-sum)
"""
import numpy as np
from typing import Optional, List
from scipy.stats import wilcoxon, mannwhitneyu


# ---------------------------------------------------------------------------
# Hypervolume (exact via inclusion-exclusion for 2D; Monte Carlo for higher D)
# ---------------------------------------------------------------------------

def compute_hypervolume(pareto_front: np.ndarray,
                        reference_point: Optional[np.ndarray] = None) -> float:
    """
    Compute hypervolume indicator.
    2D: exact sweep-line algorithm.
    3D+: Monte Carlo approximation.
    """
    pareto_front = _as_2d_finite_array(pareto_front)
    if len(pareto_front) == 0:
        return 0.0
    n_obj = pareto_front.shape[1]

    reference_point = normalize_reference_point(pareto_front, reference_point)

    # Points outside the reference box do not contribute to minimization HV.
    pf = pareto_front[np.all(pareto_front < reference_point, axis=1)]
    if len(pf) == 0:
        return 0.0
    pf = filter_nondominated(pf)

    if n_obj == 2:
        return _hv_2d(pf, reference_point)
    elif n_obj == 3:
        return _hv_recursive(pf, reference_point)
    else:
        return _hv_monte_carlo(pf, reference_point, n_samples=50000)


def _as_2d_finite_array(values: np.ndarray) -> np.ndarray:
    """Return a finite 2D float array, dropping rows with NaN/inf."""
    arr = np.asarray(values, dtype=float)
    if arr.size == 0:
        return np.empty((0, 0))
    if arr.ndim == 1:
        arr = arr.reshape(1, -1)
    if arr.ndim != 2:
        return np.empty((0, 0))
    return arr[np.all(np.isfinite(arr), axis=1)]


def infer_reference_point(pareto_front: np.ndarray) -> np.ndarray:
    """Infer a conservative nadir reference point for minimization metrics."""
    pf = _as_2d_finite_array(pareto_front)
    if len(pf) == 0:
        return np.array([])
    worst = np.max(pf, axis=0)
    best = np.min(pf, axis=0)
    span = worst - best
    margin = np.maximum(span * 0.1, np.maximum(np.abs(worst) * 0.05, 1e-6))
    return worst + margin


def normalize_reference_point(
    pareto_front: np.ndarray,
    reference_point: Optional[np.ndarray] = None,
) -> np.ndarray:
    """
    Return a valid HV reference point that is worse than the current front.

    Benchmark reference points are often chosen around the true Pareto front.
    Early generations can sit entirely outside that box, making HV exactly
    zero for many generations. For live diagnostics we expand the reference
    just enough to dominate the current approximation, while preserving the
    configured reference point whenever it is already usable.
    """
    pf = _as_2d_finite_array(pareto_front)
    if len(pf) == 0:
        return np.array([])

    inferred = infer_reference_point(pf)
    if reference_point is None:
        return inferred

    ref = np.asarray(reference_point, dtype=float)
    if ref.shape != (pf.shape[1],) or not np.all(np.isfinite(ref)):
        return inferred

    return np.maximum(ref, inferred)


def filter_nondominated(points: np.ndarray) -> np.ndarray:
    """Keep objective-unique non-dominated points for minimization."""
    pts = _as_2d_finite_array(points)
    if len(pts) <= 1:
        return pts

    keep = np.ones(len(pts), dtype=bool)
    for i, p in enumerate(pts):
        if not keep[i]:
            continue
        dominates_p = np.all(pts <= p, axis=1) & np.any(pts < p, axis=1)
        if np.any(dominates_p):
            keep[i] = False

    nd = pts[keep]
    if len(nd) <= 1:
        return nd

    _, unique_idx = np.unique(np.round(nd, decimals=12), axis=0, return_index=True)
    return nd[np.sort(unique_idx)]


def _hv_2d(pf: np.ndarray, ref: np.ndarray) -> float:
    """Exact 2D hypervolume: sweep line."""
    sorted_pf = pf[np.argsort(pf[:, 0])]
    hv = 0.0
    prev_f2 = ref[1]
    for point in sorted_pf:
        width = ref[0] - point[0]
        height = prev_f2 - point[1]
        if width > 0 and height > 0:
            hv += width * height
        prev_f2 = min(prev_f2, point[1])
    return hv


def _hv_3d_wfg(pf: np.ndarray, ref: np.ndarray) -> float:
    """3D hypervolume using recursive WFG algorithm (simplified)."""
    # Sort by first objective
    sorted_pf = pf[np.argsort(pf[:, 0])]
    hv = 0.0
    for i, p in enumerate(sorted_pf):
        if i == 0:
            width = ref[0] - p[0]
        else:
            width = sorted_pf[i - 1][0] - p[0]
        # Project remaining points onto 2D slice
        slice_pf = sorted_pf[i:, 1:]
        slice_ref = ref[1:]
        slice_hv = _hv_2d(slice_pf, slice_ref)
        hv += width * slice_hv
    return hv


def _hv_recursive(pf: np.ndarray, ref: np.ndarray) -> float:
    """Exact recursive dominated hypervolume for small objective counts."""
    pf = filter_nondominated(pf)
    if len(pf) == 0:
        return 0.0
    if pf.shape[1] == 1:
        return float(max(0.0, ref[0] - np.min(pf[:, 0])))
    if pf.shape[1] == 2:
        return _hv_2d(pf, ref)

    sorted_pf = pf[np.argsort(pf[:, 0])]
    hv = 0.0
    prev = ref[0]
    for i in range(len(sorted_pf) - 1, -1, -1):
        x = sorted_pf[i, 0]
        width = prev - x
        if width > 0:
            hv += width * _hv_recursive(sorted_pf[:i + 1, 1:], ref[1:])
            prev = x
    return float(max(hv, 0.0))


def _hv_monte_carlo(pf: np.ndarray, ref: np.ndarray,
                    n_samples: int = 50000) -> float:
    """Monte Carlo hypervolume approximation for high-dimensional cases."""
    lb = np.min(pf, axis=0)
    volume = np.prod(ref - lb)
    samples = lb + np.random.rand(n_samples, pf.shape[1]) * (ref - lb)
    dominated = np.zeros(n_samples, dtype=bool)
    for point in pf:
        mask = np.all(samples >= point, axis=1)
        dominated |= mask
    return float(volume * np.mean(dominated))


# ---------------------------------------------------------------------------
# Inverted Generational Distance (IGD)
# ---------------------------------------------------------------------------

def compute_igd(approx_front: np.ndarray,
                true_front: Optional[np.ndarray]) -> Optional[float]:
    """
    IGD: average distance from each point in true PF to nearest in approx PF.
    Lower is better.
    """
    if true_front is None:
        return None
    approx_front = _as_2d_finite_array(approx_front)
    true_front = _as_2d_finite_array(true_front)
    if len(approx_front) == 0 or len(true_front) == 0:
        return None
    if approx_front.shape[1] != true_front.shape[1]:
        return None
    dists = []
    for p in true_front:
        d = np.min(np.linalg.norm(approx_front - p, axis=1))
        dists.append(d)
    return float(np.mean(dists))


def compute_igd_plus(approx_front: np.ndarray,
                     true_front: Optional[np.ndarray]) -> Optional[float]:
    """IGD+ (Ishibuchi 2015): uses Pareto-based distance."""
    if true_front is None:
        return None
    approx_front = _as_2d_finite_array(approx_front)
    true_front = _as_2d_finite_array(true_front)
    if len(approx_front) == 0 or len(true_front) == 0:
        return None
    if approx_front.shape[1] != true_front.shape[1]:
        return None
    dists = []
    for p in true_front:
        diffs = np.maximum(approx_front - p, 0)
        d = np.min(np.linalg.norm(diffs, axis=1))
        dists.append(d)
    return float(np.mean(dists))


# ---------------------------------------------------------------------------
# Generational Distance (GD)
# ---------------------------------------------------------------------------

def compute_gd(approx_front: np.ndarray,
               true_front: Optional[np.ndarray]) -> Optional[float]:
    """
    GD: average distance from each approximation point to nearest true PF point.
    Lower is better.
    """
    if true_front is None:
        return None
    approx_front = _as_2d_finite_array(approx_front)
    true_front = _as_2d_finite_array(true_front)
    if len(approx_front) == 0 or len(true_front) == 0:
        return None
    if approx_front.shape[1] != true_front.shape[1]:
        return None
    dists = []
    for p in approx_front:
        d = np.min(np.linalg.norm(true_front - p, axis=1))
        dists.append(d)
    return float(np.mean(dists))


# ---------------------------------------------------------------------------
# Spread / Delta metric (Deb 2002)
# ---------------------------------------------------------------------------

def compute_spread(pareto_front: np.ndarray) -> Optional[float]:
    """
    Spread (Δ): measures distribution quality of Pareto front.
    Lower is better (0 = perfectly spread).
    """
    if len(pareto_front) < 2:
        return None
    n_obj = pareto_front.shape[1]
    if n_obj != 2:
        # Simplified: just return spacing metric for > 2 objectives
        return compute_spacing(pareto_front)

    pf = pareto_front[np.argsort(pareto_front[:, 0])]
    dists = np.linalg.norm(np.diff(pf, axis=0), axis=1)
    d_mean = np.mean(dists)
    d_f = np.linalg.norm(pf[0] - pf[-1])   # extreme distance (approx)
    if d_mean < 1e-10:
        return 1.0
    delta = (d_f + np.sum(np.abs(dists - d_mean))) / (d_f + len(dists) * d_mean)
    return float(delta)


def compute_spacing(pareto_front: np.ndarray) -> Optional[float]:
    """
    Spacing metric: measures uniformity of solution distribution.
    Lower is better (0 = perfectly uniform).
    """
    if len(pareto_front) < 2:
        return None
    n = len(pareto_front)
    d = []
    for i, p in enumerate(pareto_front):
        dists = np.linalg.norm(pareto_front - p, axis=1)
        dists[i] = np.inf
        d.append(np.min(dists))
    d = np.array(d)
    d_mean = np.mean(d)
    spacing = np.sqrt(np.sum((d - d_mean) ** 2) / max(n - 1, 1))
    return float(spacing)


# ---------------------------------------------------------------------------
# Coverage (C-metric)
# ---------------------------------------------------------------------------

def compute_coverage(set_a: np.ndarray, set_b: np.ndarray) -> float:
    """
    C(A, B): fraction of B dominated by at least one solution in A.
    C(A,B) = 1 means A dominates all of B.
    """
    if len(set_b) == 0:
        return 1.0
    if len(set_a) == 0:
        return 0.0
    count = 0
    for b in set_b:
        for a in set_a:
            if np.all(a <= b) and np.any(a < b):
                count += 1
                break
    return count / len(set_b)


# ---------------------------------------------------------------------------
# Statistical tests
# ---------------------------------------------------------------------------

def wilcoxon_rank_sum_test(data1: List[float],
                            data2: List[float]) -> dict:
    """
    Wilcoxon rank-sum test for comparing two algorithm runs.
    Returns p-value, test statistic, and interpretation.
    """
    if len(data1) < 2 or len(data2) < 2:
        return {'p_value': None, 'statistic': None, 'significant': None}
    stat, p = mannwhitneyu(data1, data2, alternative='two-sided')
    return {
        'p_value': float(p),
        'statistic': float(stat),
        'significant': bool(p < 0.05),
        'interpretation': (
            'Significant difference (p<0.05)' if p < 0.05
            else 'No significant difference (p≥0.05)'
        ),
    }


def compute_all_metrics(pareto_front: np.ndarray,
                         true_front: Optional[np.ndarray] = None,
                         reference_point: Optional[np.ndarray] = None,
                         population: Optional[np.ndarray] = None) -> dict:
    """Compute the full suite of performance metrics."""
    if len(pareto_front) == 0:
        return {k: None for k in
                ['hypervolume', 'igd', 'igd_plus', 'gd', 'spread',
                 'spacing', 'n_solutions']}

    ref = (np.array(reference_point, dtype=float) if reference_point is not None
           else infer_reference_point(pareto_front))

    return {
        'hypervolume': compute_hypervolume(pareto_front, ref),
        'igd': compute_igd(pareto_front, true_front),
        'igd_plus': compute_igd_plus(pareto_front, true_front) if true_front is not None else None,
        'gd': compute_gd(pareto_front, true_front),
        'spread': compute_spread(pareto_front),
        'spacing': compute_spacing(pareto_front),
        'n_solutions': len(pareto_front),
    }
