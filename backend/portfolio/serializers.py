from rest_framework import serializers
from .models import PortfolioProblem, PortfolioOptimizationRun, PortfolioHolding, PortfolioBacktestResult

class PortfolioProblemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioProblem
        fields = '__all__'

class PortfolioOptimizationRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioOptimizationRun
        fields = '__all__'

class PortfolioHoldingSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioHolding
        fields = '__all__'

class PortfolioBacktestResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = PortfolioBacktestResult
        fields = '__all__'
