from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ExperimentViewSet, AlgorithmRunViewSet,
    GenerationViewSet, ComparisonReportViewSet,
)

router = DefaultRouter()
router.register(r'', ExperimentViewSet, basename='experiment')
router.register(r'runs', AlgorithmRunViewSet, basename='run')
router.register(r'generations', GenerationViewSet, basename='generation')
router.register(r'reports', ComparisonReportViewSet, basename='report')

urlpatterns = [
    path('', include(router.urls)),
]
