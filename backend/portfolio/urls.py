from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PortfolioProblemViewSet, PortfolioOptimizationRunViewSet

router = DefaultRouter()
router.register(r'problems', PortfolioProblemViewSet)
router.register(r'runs', PortfolioOptimizationRunViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
