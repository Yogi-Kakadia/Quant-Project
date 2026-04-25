"""
Real-world engineering optimization problems.
Classic constrained multi-objective engineering design problems.
"""
import numpy as np
from .base import Problem


class WeldedBeam(Problem):
    """
    Welded Beam Design Problem.
    Minimize: cost and deflection
    Subject to: shear stress, bending stress, and geometric constraints.
    Variables: [h, l, t, b] (weld thickness, weld length, bar depth, bar width)
    """
    name = 'WeldedBeam'
    description = 'Welded Beam: minimize cost & max deflection. 4 variables, 7 constraints.'
    n_variables = 4
    n_objectives = 2
    n_constraints = 7
    reference_point = [4.0, 0.015]

    @property
    def bounds(self):
        lb = np.array([0.1, 0.1, 0.1, 0.1])
        ub = np.array([2.0, 10.0, 10.0, 2.0])
        return lb, ub

    def objectives(self, x):
        h, l, t, b = x
        # Cost
        f1 = 1.10471 * h ** 2 * l + 0.04811 * t * b * (14.0 + l)
        # End deflection (maximize stiffness -> minimize deflection)
        E = 30e6  # Young's modulus (psi)
        P = 6000  # Load (lb)
        L = 14.0  # Beam length (in)
        f2 = 65856000 / (E * t ** 3 * b) * (P * L ** 3 / 3)
        return np.array([f1, f2])

    def constraints(self, x):
        h, l, t, b = x
        P = 6000
        L = 14.0
        E = 30e6
        G = 12e6
        tau_max = 13600
        sigma_max = 30000
        delta_max = 0.25

        # Shear stress
        M = P * (L + l / 2)
        R = np.sqrt((l ** 2) / 4 + ((h + t) / 2) ** 2)
        J = 2 * (np.sqrt(2) * h * l * ((l ** 2) / 12 + ((h + t) / 2) ** 2))
        tau_prime = P / (np.sqrt(2) * h * l)
        tau_dprime = M * R / J
        tau = np.sqrt(tau_prime ** 2 + 2 * tau_prime * tau_dprime * l / (2 * R) + tau_dprime ** 2)

        sigma = 6 * P * L / (b * t ** 2)
        delta = 4 * P * L ** 3 / (E * t ** 3 * b)
        Pc = 4.013 * E * np.sqrt(t ** 2 * b ** 6 / 36) * (1 - t / (2 * L) * np.sqrt(E / (4 * G))) / L ** 2

        g = np.array([
            tau - tau_max,               # g1: shear stress
            sigma - sigma_max,           # g2: bending stress
            h - b,                       # g3: geometric
            0.10471 * h ** 2 + 0.04811 * t * b * (14.0 + l) - 5.0,  # g4
            0.125 - h,                   # g5: min weld size
            delta - delta_max,           # g6: deflection limit
            P - Pc,                      # g7: buckling load
        ])
        return g


class PressureVessel(Problem):
    """
    Pressure Vessel Design Problem.
    Minimize: total cost and weight.
    Variables: [Ts, Th, R, L] (shell thickness, head thickness, inner radius, length)
    """
    name = 'PressureVessel'
    description = 'Pressure Vessel: minimize cost & weight. 4 variables, 4 constraints.'
    n_variables = 4
    n_objectives = 2
    n_constraints = 4
    reference_point = [8000.0, 400.0]

    @property
    def bounds(self):
        lb = np.array([0.0625, 0.0625, 10.0, 10.0])
        ub = np.array([6.1875, 6.1875, 200.0, 200.0])
        return lb, ub

    def objectives(self, x):
        Ts, Th, R, L = x
        # Total cost
        f1 = (0.6224 * Ts * R * L + 1.7781 * Th * R ** 2 +
               3.1661 * Ts ** 2 * L + 19.84 * Ts ** 2 * R)
        # Weight of vessel material
        f2 = (2 * np.pi * R ** 2 * Ts + 2 * np.pi * R * L * Ts +
               (4 / 3) * np.pi * R ** 3 * Th)
        return np.array([f1, f2])

    def constraints(self, x):
        Ts, Th, R, L = x
        g1 = -Ts + 0.0193 * R
        g2 = -Th + 0.00954 * R
        g3 = -np.pi * R ** 2 * L - (4 / 3) * np.pi * R ** 3 + 1296000
        g4 = L - 240
        return np.array([g1, g2, g3, g4])


class SpeedReducer(Problem):
    """
    Speed Reducer Design (Gear Train).
    Minimize: weight and volume.
    Variables: [b, m, z, l1, l2, d1, d2] (face width, module, num teeth, shaft lengths, diameters)
    """
    name = 'SpeedReducer'
    description = 'Speed Reducer: minimize weight & volume. 7 variables, 11 constraints.'
    n_variables = 7
    n_objectives = 2
    n_constraints = 11
    reference_point = [4000.0, 10000.0]

    @property
    def bounds(self):
        lb = np.array([2.6, 0.7, 17, 7.3, 7.3, 2.9, 5.0])
        ub = np.array([3.6, 0.8, 28, 8.3, 8.3, 3.9, 5.5])
        return lb, ub

    def objectives(self, x):
        b, m, z, l1, l2, d1, d2 = x
        # Weight
        f1 = (0.7854 * b * m ** 2 * (3.3333 * z ** 2 + 14.9334 * z - 43.0934) -
               1.508 * b * (d1 ** 2 + d2 ** 2) +
               7.4777 * (d1 ** 3 + d2 ** 3) +
               0.7854 * (l1 * d1 ** 2 + l2 * d2 ** 2))
        # Stress (minimize)
        f2 = np.sqrt((745 * l1 / (m * z)) ** 2 + 16.9e6) / (0.1 * d1 ** 3)
        return np.array([f1, f2])

    def constraints(self, x):
        b, m, z, l1, l2, d1, d2 = x
        g = np.array([
            27 / (b * m ** 2 * z) - 1,
            397.5 / (b * m ** 2 * z ** 2) - 1,
            1.93 * l1 ** 3 / (m * z * d1 ** 4) - 1,
            1.93 * l2 ** 3 / (m * z * d2 ** 4) - 1,
            np.sqrt((745 * l1 / (m * z)) ** 2 + 16.9e6) / (110 * d1 ** 3) - 1,
            np.sqrt((745 * l2 / (m * z)) ** 2 + 157.5e6) / (85 * d2 ** 3) - 1,
            m * z / 40 - 1,
            5 * m / b - 1,
            b / (12 * m) - 1,
            1.5 * d1 + 1.9 - l1,
            1.1 * d2 + 1.9 - l2,
        ])
        return g


class BicycleFrame(Problem):
    """
    Bicycle Frame Design.
    Minimize: weight and maximum stress.
    Variables: [t1, t2, t3] (tube thicknesses for seat tube, down tube, chain stay)
    """
    name = 'BicycleFrame'
    description = 'Bicycle Frame: minimize weight & max stress. 3 variables, 3 constraints.'
    n_variables = 3
    n_objectives = 2
    n_constraints = 3
    reference_point = [5.0, 50000.0]

    @property
    def bounds(self):
        return np.array([0.5, 0.5, 0.5]), np.array([5.0, 5.0, 5.0])

    def objectives(self, x):
        t1, t2, t3 = x
        # Weight (proportional to tube cross-section)
        rho = 7800  # Steel density (kg/m^3)
        L = np.array([0.6, 0.5, 0.45])  # Tube lengths (m)
        r = np.array([0.025, 0.025, 0.02])  # Outer radii (m)
        A = np.array([np.pi * (r[i] ** 2 - (r[i] - t[i] * 1e-3) ** 2)
                      for i, t in enumerate([t1, t2, t3])])
        f1 = float(np.sum(rho * A * L))
        # Max stress (simplified beam model)
        F = 1000  # Applied load (N)
        sigma = np.array([F * L[i] / (2 * A[i] * r[i]) for i, t in enumerate([t1, t2, t3])])
        f2 = float(np.max(sigma))
        return np.array([f1, f2])

    def constraints(self, x):
        t1, t2, t3 = x
        # Min thickness
        g1 = 0.5 - t1
        g2 = 0.5 - t2
        g3 = 0.5 - t3
        return np.array([g1, g2, g3])


class TrussStructure(Problem):
    """
    10-bar truss structure design.
    Minimize: weight and maximum deflection.
    Variables: Cross-sectional areas of 10 bars.
    """
    name = 'TrussStructure'
    description = '10-bar Truss: minimize weight & deflection. 10 variables.'
    n_variables = 10
    n_objectives = 2
    n_constraints = 3
    reference_point = [10000.0, 0.1]

    L = 360.0   # in
    E = 1e7     # psi
    P = 1e5     # lb load

    @property
    def bounds(self):
        return np.full(10, 0.1), np.full(10, 35.0)

    def objectives(self, x):
        rho = 0.1  # lb/in^3
        # Bar lengths (simplified 10-bar truss geometry)
        L_bars = np.array([
            self.L, self.L, self.L, self.L,
            self.L * np.sqrt(2), self.L * np.sqrt(2),
            self.L, self.L, self.L, self.L
        ])
        f1 = float(rho * np.sum(x * L_bars))
        # Simplified deflection (proportional to 1/A)
        f2 = float(self.P * np.sum(L_bars / (self.E * x)))
        return np.array([f1, f2])

    def constraints(self, x):
        # Stress constraints (simplified)
        sigma_max = 25000  # psi
        sigma = self.P / x
        g1 = np.max(sigma) - sigma_max
        g2 = np.min(x) - 0.1
        g3 = np.max(x) - 35.0
        return np.array([g1, g2, g3])


ENGINEERING_PROBLEMS = {
    'WeldedBeam': WeldedBeam,
    'PressureVessel': PressureVessel,
    'SpeedReducer': SpeedReducer,
    'BicycleFrame': BicycleFrame,
    'TrussStructure': TrussStructure,
}
