from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import MarketAsset, MarketPriceHistory, MarketUniverse, MarketCovarianceMatrix
from .serializers import MarketAssetSerializer, MarketUniverseSerializer, MarketCovarianceMatrixSerializer
from .tasks import sync_market_data_task, process_universe_analytics_task

class MarketAssetViewSet(viewsets.ModelViewSet):
    queryset = MarketAsset.objects.all()
    serializer_class = MarketAssetSerializer

    @action(detail=True, methods=['post'])
    def sync(self, request, pk=None):
        asset = self.get_object()
        sync_market_data_task.delay(asset.ticker)
        return Response({'status': 'Sync task triggered'}, status=status.HTTP_202_ACCEPTED)

class MarketUniverseViewSet(viewsets.ModelViewSet):
    queryset = MarketUniverse.objects.all()
    serializer_class = MarketUniverseSerializer

    @action(detail=True, methods=['post'])
    def process_analytics(self, request, pk=None):
        universe = self.get_object()
        process_universe_analytics_task.delay(str(universe.id))
        return Response({'status': 'Analytics processing triggered'}, status=status.HTTP_202_ACCEPTED)

    @action(detail=True, methods=['get'])
    def latest_covariance(self, request, pk=None):
        universe = self.get_object()
        cov = MarketCovarianceMatrix.objects.filter(universe=universe).order_by('-estimation_date').first()
        if not cov:
            return Response({'error': 'No covariance data found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(MarketCovarianceMatrixSerializer(cov).data)
