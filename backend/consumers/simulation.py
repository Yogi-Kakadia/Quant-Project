"""
WebSocket consumer for real-time algorithm simulation streaming.
Frontend connects to ws://host/ws/simulation/<run_id>/
and receives generation-by-generation updates.
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer


class SimulationConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        self.run_id = self.scope['url_route']['kwargs']['run_id']
        self.group_name = f'simulation_{self.run_id}'

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Immediately send current run status
        await self.send_current_status()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        """Handle messages from frontend (e.g., cancel requests)."""
        data = json.loads(text_data)
        msg_type = data.get('type')

        if msg_type == 'cancel':
            await self.handle_cancel()
        elif msg_type == 'ping':
            await self.send(json.dumps({'type': 'pong'}))

    async def simulation_update(self, event):
        """Relay algorithm update from Celery task to WebSocket client."""
        await self.send(json.dumps(event['data']))

    async def send_current_status(self):
        """Send current run status on WebSocket connect."""
        from channels.db import database_sync_to_async
        from experiments.models import AlgorithmRun

        @database_sync_to_async
        def get_run_data():
            try:
                run = AlgorithmRun.objects.get(id=self.run_id)
                latest_gen = run.generations.order_by('-generation_number').first()
                latest_pareto_gen = run.generations.filter(
                    pareto_front__isnull=False
                ).order_by('-generation_number').first()
                pareto = (
                    latest_gen.pareto_front if latest_gen and latest_gen.pareto_front
                    else latest_pareto_gen.pareto_front if latest_pareto_gen else None
                )
                history = list(run.generations.order_by('generation_number').values(
                    'generation_number', 'hypervolume', 'igd', 'igd_plus', 'gd',
                    'spread', 'n_pareto', 'n_feasible', 'pareto_front',
                ))
                return {
                    'type': 'status',
                    'run_id': str(run.id),
                    'algorithm': run.algorithm_name,
                    'problem': run.experiment.problem_name,
                    'status': run.status,
                    'max_gen': run.config.get('max_gen', 200),
                    'current_gen': latest_gen.generation_number if latest_gen else 0,
                    'pareto_front': pareto or [],
                    'metrics': {
                        'hypervolume': latest_gen.hypervolume if latest_gen else None,
                        'igd': latest_gen.igd if latest_gen else None,
                        'igd_plus': latest_gen.igd_plus if latest_gen else None,
                        'gd': latest_gen.gd if latest_gen else None,
                        'spread': latest_gen.spread if latest_gen else None,
                        'n_pareto': latest_gen.n_pareto if latest_gen else None,
                        'n_feasible': latest_gen.n_feasible if latest_gen else None,
                    } if latest_gen else {},
                    'history': [
                        {
                            'generation': h['generation_number'],
                            'hypervolume': h['hypervolume'],
                            'igd': h['igd'],
                            'igd_plus': h['igd_plus'],
                            'gd': h['gd'],
                            'spread': h['spread'],
                            'n_pareto': h['n_pareto'],
                            'n_feasible': h['n_feasible'],
                            'pareto_front': h['pareto_front'],
                        }
                        for h in history
                    ],
                }
            except AlgorithmRun.DoesNotExist:
                return {'type': 'error', 'error': 'Run not found'}
            except Exception as exc:
                return {'type': 'error', 'error': str(exc)}

        data = await get_run_data()
        await self.send(json.dumps(data))

    async def handle_cancel(self):
        """Cancel the running Celery task."""
        from channels.db import database_sync_to_async
        from experiments.models import AlgorithmRun
        from pca_de.celery import app as celery_app

        @database_sync_to_async
        def cancel_run():
            try:
                run = AlgorithmRun.objects.get(id=self.run_id)
                if run.status == 'running' and run.celery_task_id:
                    celery_app.control.revoke(run.celery_task_id, terminate=True)
                    run.status = 'cancelled'
                    run.save(update_fields=['status'])
                    return True
                return False
            except AlgorithmRun.DoesNotExist:
                return False

        cancelled = await cancel_run()
        await self.send(json.dumps({
            'type': 'cancelled' if cancelled else 'error',
            'run_id': self.run_id,
        }))
