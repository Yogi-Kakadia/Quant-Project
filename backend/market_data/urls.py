from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MarketAssetViewSet, MarketUniverseViewSet

router = DefaultRouter()
router.register(r'assets', MarketAssetViewSet)
router.register(r'universes', MarketUniverseViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
