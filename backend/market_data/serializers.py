from rest_framework import serializers
from .models import MarketAsset, MarketPriceHistory, MarketUniverse, MarketCovarianceMatrix

class MarketAssetSerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketAsset
        fields = '__all__'

class MarketPriceHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketPriceHistory
        fields = '__all__'

class MarketUniverseSerializer(serializers.ModelSerializer):
    asset_count = serializers.IntegerField(source='assets.count', read_only=True)
    assets_detail = MarketAssetSerializer(source='assets', many=True, read_only=True)
    
    class Meta:
        model = MarketUniverse
        fields = ['id', 'name', 'description', 'assets', 'assets_detail', 'asset_count', 'lookback_days', 'rebalance_frequency', 'created_at']

class MarketCovarianceMatrixSerializer(serializers.ModelSerializer):
    class Meta:
        model = MarketCovarianceMatrix
        fields = '__all__'
