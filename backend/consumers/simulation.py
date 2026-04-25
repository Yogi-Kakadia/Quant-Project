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
                return {
                    'type': 'status',
                    'run_id': str(run.id),
                    'algorithm': run.algorithm_name,
                    'status': run.status,
                    'max_gen': run.config.get('max_gen', 200),
                    'current_gen': latest_gen.generation_number if latest_gen else 0,
                    'metrics': {
                        'hypervolume': latest_gen.hypervolume if latest_gen else None,
                        'igd': latest_gen.igd if latest_gen else None,
                        'n_pareto': latest_gen.n_pareto if latest_gen else None,
                    } if latest_gen else {},
                }
            except AlgorithmRun.DoesNotExist:
                return {'type': 'error', 'error': 'Run not found'}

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
