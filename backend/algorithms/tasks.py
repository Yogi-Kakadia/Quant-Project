"""
Celery tasks for running optimization algorithms in background.
Streams progress updates via Django Channels (WebSocket) per generation.
"""
import logging
from celery import shared_task
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from django.utils import timezone
import numpy as np

logger = logging.getLogger(__name__)
channel_layer = get_channel_layer()


def send_ws_update(run_id: str, data: dict):
    """Push a message to the WebSocket group for this run."""
    try:
        async_to_sync(channel_layer.group_send)(
            f'simulation_{run_id}',
            {'type': 'simulation.update', 'data': data}
        )
    except Exception as e:
        logger.warning(f"WS send failed for run {run_id}: {e}")


@shared_task(bind=True, max_retries=0)
def run_algorithm_task(self, run_id: str):
    """
    Execute one algorithm run:
      1. Load experiment + run config from DB
      2. Instantiate problem and algorithm
      3. Run generation loop
      4. Stream each generation via WebSocket
      5. Store key generations in DB
      6. Save final results
    """
    from experiments.models import AlgorithmRun, Generation
    from problems.benchmark import get_problem
    from algorithms.core.pca_de import PMODE, HECPDE, MODE, AlgorithmConfig
    from algorithms.core.nsga2 import NSGA2
    from algorithms.core.spea2 import SPEA2
    from algorithms.core.jade import JADE

    ALGORITHM_MAP = {
        'PMODE': PMODE,
        'HECO-PDE': HECPDE,
        'MODE': MODE,
        'NSGA-II': NSGA2,
        'SPEA2': SPEA2,
        'JADE': JADE,
    }

    try:
        run = AlgorithmRun.objects.get(id=run_id)
        run.status = 'running'
        run.started_at = timezone.now()
        run.save(update_fields=['status', 'started_at'])

        exp = run.experiment
        problem = get_problem(exp.problem_name, **exp.problem_config)

        cfg_data = run.config
        config = AlgorithmConfig(
            pop_size=cfg_data.get('pop_size', 100),
            max_gen=cfg_data.get('max_gen', 200),
            F=cfg_data.get('F', 0.5),
            CR=cfg_data.get('CR', 0.9),
            seed=cfg_data.get('seed', None),
            pca_interval=cfg_data.get('pca_interval', 5),
            pca_components=cfg_data.get('pca_components', 0),
            archive_size=cfg_data.get('archive_size', 100),
            n_neighbors=cfg_data.get('n_neighbors', 10),
            epsilon_0=cfg_data.get('epsilon_0', 1e-4),
        )

        alg_cls = ALGORITHM_MAP.get(run.algorithm_name)
        if alg_cls is None:
            raise ValueError(f"Unknown algorithm: {run.algorithm_name}")

        optimizer = alg_cls(problem, config)

        # Notify frontend that run has started
        send_ws_update(run_id, {
            'type': 'started',
            'run_id': run_id,
            'algorithm': run.algorithm_name,
            'problem': exp.problem_name,
            'max_gen': config.max_gen,
        })

        STORE_EVERY = max(1, config.max_gen // 50)  # Store ~50 snapshots

        for snap in optimizer.run():
            gen = snap.generation

            # Send live WebSocket update every generation
            ws_data = {
                'type': 'generation',
                'run_id': run_id,
                'generation': gen,
                'total': config.max_gen,
                'progress': round((gen + 1) / config.max_gen * 100, 1),
                'pareto_front': snap.pareto_front,
                'metrics': snap.metrics,
                'pca_info': snap.pca_info,
            }
            send_ws_update(run_id, ws_data)

            # Store generation in DB (all gens for metrics, full data every N gens)
            store_full = (gen % STORE_EVERY == 0) or (gen == config.max_gen - 1)
            m = snap.metrics

            gen_obj = Generation(
                run=run,
                generation_number=gen,
                hypervolume=m.get('hypervolume'),
                igd=m.get('igd'),
                igd_plus=m.get('igd_plus'),
                gd=m.get('gd'),
                spread=m.get('spread'),
                spacing=m.get('spacing'),
                n_pareto=m.get('n_pareto', 0),
                n_feasible=m.get('n_feasible', 0),
                avg_violation=m.get('avg_violation', 0.0),
                pca_explained_variance=(
                    snap.pca_info.get('explained_variance_ratio')
                    if snap.pca_info else None
                ),
                pca_n_components=(
                    snap.pca_info.get('n_components') if snap.pca_info else None
                ),
                pareto_front=snap.pareto_front if store_full else None,
                population_sample=(
                    _sample_population(snap.population) if store_full else None
                ),
            )
            gen_obj.save()

        # Save final results
        final_snap = optimizer.history[-1]
        fm = final_snap.metrics
        run.status = 'completed'
        run.completed_at = timezone.now()
        run.final_hypervolume = fm.get('hypervolume')
        run.final_igd = fm.get('igd')
        run.final_igd_plus = fm.get('igd_plus')
        run.final_gd = fm.get('gd')
        run.final_spread = fm.get('spread')
        run.final_n_pareto = fm.get('n_pareto', 0)
        run.final_pareto_front = final_snap.pareto_front
        run.final_population = _sample_population(final_snap.population, n=200)
        run.save()

        # Check if all experiment runs are done
        _update_experiment_status(exp)

        send_ws_update(run_id, {
            'type': 'completed',
            'run_id': run_id,
            'final_metrics': fm,
            'n_generations': config.max_gen,
        })

        logger.info(f"Run {run_id} completed. HV={fm.get('hypervolume'):.4f}")
        return {'status': 'completed', 'run_id': run_id}

    except Exception as exc:
        logger.exception(f"Run {run_id} failed: {exc}")
        try:
            run = AlgorithmRun.objects.get(id=run_id)
            run.status = 'failed'
            run.error_message = str(exc)
            run.completed_at = timezone.now()
            run.save(update_fields=['status', 'error_message', 'completed_at'])
            _update_experiment_status(run.experiment)
            send_ws_update(run_id, {
                'type': 'error',
                'run_id': run_id,
                'error': str(exc),
            })
        except Exception:
            pass
        raise


def _sample_population(population: list, n: int = 100) -> list:
    """Return a random sample of population for storage (reduce DB size)."""
    if len(population) <= n:
        return population
    indices = np.random.choice(len(population), size=n, replace=False)
    return [population[i] for i in sorted(indices)]


def _update_experiment_status(experiment):
    """Mark experiment completed/failed when all runs finish."""
    runs = experiment.runs.all()
    statuses = set(runs.values_list('status', flat=True))
    if statuses <= {'completed', 'failed', 'cancelled'}:
        if 'completed' in statuses:
            experiment.status = 'completed'
        else:
            experiment.status = 'failed'
        experiment.save(update_fields=['status'])
