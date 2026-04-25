import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from django.urls import re_path
from consumers.simulation import SimulationConsumer

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'pca_de.settings')

django_asgi_app = get_asgi_application()

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': AuthMiddlewareStack(
        URLRouter([
            re_path(r'ws/simulation/(?P<run_id>[^/]+)/$', SimulationConsumer.as_asgi()),
        ])
    ),
})
