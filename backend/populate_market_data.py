import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'pca_de.settings')
django.setup()

from market_data.models import MarketAsset, MarketUniverse
from market_data.fetchers import YahooFinanceFetcher
from market_data.processors import FinancialProcessor
from django.contrib.auth.models import User

def populate_data():
    tickers = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'AVGO', 'ADBE', 'CRM']
    
    print(f"Syncing data for: {', '.join(tickers)}")
    
    assets = []
    for ticker in tickers:
        print(f"Syncing {ticker}...")
        try:
            asset, count = YahooFinanceFetcher.sync_asset(ticker)
            assets.append(asset)
            print(f"  - Done. {count} prices synced.")
        except Exception as e:
            print(f"  - Error syncing {ticker}: {e}")
            
    # Create a universe
    admin = User.objects.filter(is_superuser=True).first()
    if not admin:
        admin = User.objects.create_superuser('admin', 'admin@example.com', 'adminpassword')
        print("Created superuser 'admin' with password 'adminpassword'")

    universe, created = MarketUniverse.objects.get_or_create(
        name="Tech Giants (S&P 500)",
        defaults={
            'description': "A universe of the top 10 technology companies for portfolio optimization testing.",
            'created_by': admin,
            'lookback_days': 252
        }
    )
    
    if assets:
        universe.assets.set(assets)
        universe.save(update_fields=['updated_at'])
    if created:
        print(f"Created universe: {universe.name}")
    else:
        print(f"Universe {universe.name} already exists. Assigned {len(assets)} assets.")

    # Process analytics
    print("Computing covariance and PCA factors...")
    try:
        cov_obj = FinancialProcessor.process_universe(universe)
        if cov_obj:
            print(f"Analytics computed successfully. Condition Number: {cov_obj.condition_number}")
    except Exception as e:
        print(f"Error computing analytics: {e}")

if __name__ == "__main__":
    populate_data()
