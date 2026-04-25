from django.urls import path
from .views import AlgorithmListView, AlgorithmDetailView

urlpatterns = [
    path('', AlgorithmListView.as_view(), name='algorithm-list'),
    path('<str:name>/', AlgorithmDetailView.as_view(), name='algorithm-detail'),
]
