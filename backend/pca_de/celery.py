import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'pca_de.settings')

app = Celery('pca_de')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()
