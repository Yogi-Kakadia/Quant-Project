from rest_framework import serializers
from django.db.models import Avg, Count, Max
from .models import MarketAsset, MarketPriceHistory, MarketUniverse, MarketCovarianceMatrix

class MarketAssetSerializer(serializers.ModelSerializer):
    latest_price = serializers.SerializerMethodField()
    latest_date = serializers.SerializerMethodField()
    return_1d = serializers.SerializerMethodField()
    return_20d = serializers.SerializerMethodField()
    volatility_20d = serializers.SerializerMethodField()
    price_points = serializers.SerializerMethodField()
    history_count = serializers.SerializerMethodField()

    class Meta:
        model = MarketAsset
        fields = '__all__'

    def _recent_prices(self, obj, n=252):
        cache_name = f'_recent_prices_{n}'
        if not hasattr(obj, cache_name):
            setattr(obj, cache_name, list(obj.price_history.order_by('-date')[:n]))
        return getattr(obj, cache_name)

    def get_latest_price(self, obj):
        prices = self._recent_prices(obj, 1)
        return float(prices[0].adjusted_close or prices[0].close) if prices else None

    def get_latest_date(self, obj):
        prices = self._recent_prices(obj, 1)
        return prices[0].date.isoformat() if prices else None

    def get_return_1d(self, obj):
        prices = self._recent_prices(obj, 1)
        return float(prices[0].daily_return) if prices and prices[0].daily_return is not None else None

    def get_return_20d(self, obj):
        prices = list(reversed(self._recent_prices(obj, 21)))
        if len(prices) < 2:
            return None
        first = float(prices[0].adjusted_close or prices[0].close)
        last = float(prices[-1].adjusted_close or prices[-1].close)
        return (last / first - 1.0) if first else None

    def get_volatility_20d(self, obj):
        returns = [
            float(p.daily_return)
            for p in self._recent_prices(obj, 21)
            if p.daily_return is not None
        ]
        if len(returns) < 2:
            return None
        import numpy as np
        return float(np.std(returns, ddof=1) * np.sqrt(252))

    def get_price_points(self, obj):
        prices = list(reversed(self._recent_prices(obj, 90)))
        return [
            {
                'date': p.date.isoformat(),
                'close': float(p.adjusted_close or p.close),
                'volume': p.volume,
                'return': float(p.daily_return) if p.daily_return is not None else None,
            }
            for p in prices
        ]

    def get_history_count(self, obj):
        return obj.price_history.count()

class MarketPriceHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketPriceHistory
        fields = '__all__'

class MarketUniverseSerializer(serializers.ModelSerializer):
    asset_count = serializers.IntegerField(source='assets.count', read_only=True)
    assets_detail = MarketAssetSerializer(source='assets', many=True, read_only=True)
    analytics_status = serializers.SerializerMethodField()
    latest_covariance_id = serializers.SerializerMethodField()
    
    class Meta:
        model = MarketUniverse
        fields = [
            'id', 'name', 'description', 'assets', 'assets_detail', 'asset_count',
            'lookback_days', 'rebalance_frequency', 'created_at',
            'analytics_status', 'latest_covariance_id',
        ]

    def get_analytics_status(self, obj):
        has_cov = obj.covariance_matrices.exists()
        price_counts = MarketPriceHistory.objects.filter(asset__universes=obj).values(
            'asset_id'
        ).annotate(n=Count('id'))
        covered = sum(1 for row in price_counts if row['n'] > 1)
        return {
            'has_covariance': has_cov,
            'assets_with_prices': covered,
            'asset_count': obj.assets.count(),
        }

    def get_latest_covariance_id(self, obj):
        cov = obj.covariance_matrices.order_by('-estimation_date').first()
        return str(cov.id) if cov else None

class MarketCovarianceMatrixSerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketCovarianceMatrix
        fields = '__all__'
