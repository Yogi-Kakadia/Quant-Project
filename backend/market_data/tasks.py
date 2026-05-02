from celery import shared_task
from .fetchers import YahooFinanceFetcher
from .processors import FinancialProcessor
from .models import MarketUniverse, MarketAsset

@shared_task
def sync_market_data_task(ticker):
    """Task to sync a single asset's price data."""
    asset, count = YahooFinanceFetcher.sync_asset(ticker)
    return f"Synced {ticker}: {count} new prices."

@shared_task
def sync_universe_prices_task(universe_id):
    """Task to sync all assets in a universe."""
    universe = MarketUniverse.objects.get(id=universe_id)
    results = []
    for asset in universe.assets.all():
        _, count = YahooFinanceFetcher.sync_asset(asset.ticker)
        results.append(f"{asset.ticker}: {count}")
    return results

@shared_task
def process_universe_analytics_task(universe_id):
    """Task to compute covariance and PCA for a universe."""
    universe = MarketUniverse.objects.get(id=universe_id)
    cov_obj = FinancialProcessor.process_universe(universe)
    if cov_obj:
        return f"Processed analytics for {universe.name}. ID: {cov_obj.id}"
    return f"Failed to process analytics for {universe.name} (insufficient data)."
