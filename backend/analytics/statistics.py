import numpy as np
from scipy.stats import friedmanchisquare, rankdata

class StatisticalRanking:
    """Rigorous statistical ranking for multiple algorithms."""

    @staticmethod
    def friedman_test(matrix):
        """
        Friedman test for N algorithms across M problems.
        Matrix shape: (n_problems, n_algorithms)
        """
        # scipy.stats.friedmanchisquare takes *args, each arg is an array of size n_problems
        # We need to transpose matrix to get (n_algorithms, n_problems)
        try:
            stat, p = friedmanchisquare(*matrix.T)
            return float(stat), float(p)
        except ValueError:
            return 0.0, 1.0

    @staticmethod
    def compute_ranks(matrix):
        """
        Compute average ranks for algorithms.
        matrix: (n_problems, n_algorithms)
        Note: Assumes lower value is better (e.g. IGD). 
        For HV, pass negative matrix.
        """
        ranks = []
        for problem_results in matrix:
            ranks.append(rankdata(problem_results))
        
        avg_ranks = np.mean(ranks, axis=0)
        return avg_ranks.tolist()

    @staticmethod
    def holm_post_hoc(p_values, alpha=0.05):
        """
        Holm-Bonferroni correction for multiple comparisons.
        """
        n = len(p_values)
        if n == 0: return []
        
        # Sort p-values
        sorted_indices = np.argsort(p_values)
        sorted_p = np.array(p_values)[sorted_indices]
        
        results = [False] * n
        for i, p in enumerate(sorted_p):
            # Adjusted alpha = alpha / (n - i)
            adj_alpha = alpha / (n - i)
            if p < adj_alpha:
                results[sorted_indices[i]] = True
            else:
                # If one fails, all subsequent (larger) p-values fail
                break
        return results
