import uuid
from django.db import models
from django.contrib.auth.models import User

class MarketAsset(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticker = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=255)
    sector = models.CharField(max_length=100, null=True, blank=True)
    industry = models.CharField(max_length=100, null=True, blank=True)
    market_cap = models.BigIntegerField(null=True, blank=True)
    country = models.CharField(max_length=50, null=True, blank=True)
    currency = models.CharField(max_length=10, default='USD')
    exchange = models.CharField(max_length=50, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.ticker} - {self.name}"

class MarketPriceHistory(models.Model):
    asset = models.ForeignKey(MarketAsset, on_delete=models.CASCADE, related_name='price_history')
    date = models.DateField()
    open = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    high = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    low = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    close = models.DecimalField(max_digits=18, decimal_places=6)
    adjusted_close = models.DecimalField(max_digits=18, decimal_places=6, null=True, blank=True)
    volume = models.BigIntegerField(null=True, blank=True)
    daily_return = models.DecimalField(max_digits=12, decimal_places=8, null=True, blank=True)

    class Meta:
        unique_together = ('asset', 'date')
        indexes = [
            models.Index(fields=['asset', '-date']),
            models.Index(fields=['date']),
        ]

    def __str__(self):
        return f"{self.asset.ticker} ({self.date})"

class MarketUniverse(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(null=True, blank=True)
    assets = models.ManyToManyField(MarketAsset, related_name='universes')
    lookback_days = models.IntegerField(default=252)  # 1 year
    rebalance_frequency = models.CharField(max_length=20, default='monthly')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

class MarketFactorData(models.Model):
    universe = models.ForeignKey(MarketUniverse, on_delete=models.CASCADE, related_name='factors')
    date = models.DateField()
    factor_name = models.CharField(max_length=50)  # 'MKT', 'SMB', 'HML', 'MOM', 'PC1', etc.
    factor_value = models.DecimalField(max_digits=12, decimal_places=8)

    class Meta:
        unique_together = ('universe', 'date', 'factor_name')

class MarketCovarianceMatrix(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    universe = models.ForeignKey(MarketUniverse, on_delete=models.CASCADE, related_name='covariance_matrices')
    estimation_date = models.DateField()
    method = models.CharField(max_length=50, default='sample')  # 'sample', 'shrinkage', 'factor'
    matrix_data = models.JSONField()  # {tickers: [], values: [[...]]}
    pca_components = models.JSONField(null=True, blank=True)  # {explained_variance: [], components: [[]]}
    condition_number = models.DecimalField(max_digits=15, decimal_places=4, null=True, blank=True)

    class Meta:
        unique_together = ('universe', 'estimation_date', 'method')
