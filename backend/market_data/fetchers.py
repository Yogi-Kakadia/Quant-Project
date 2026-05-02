import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from .models import MarketAsset, MarketPriceHistory

class YahooFinanceFetcher:
    """Fetcher for historical market data from Yahoo Finance."""
    
    @staticmethod
    def fetch_asset_info(ticker):
        """Fetch metadata for a single ticker."""
        asset = yf.Ticker(ticker)
        try:
            info = asset.info
        except Exception:
            info = {}
        
        data = {
            'name': info.get('longName', ticker),
            'sector': info.get('sector'),
            'industry': info.get('industry'),
            'market_cap': info.get('marketCap'),
            'country': info.get('country'),
            'currency': info.get('currency', 'USD'),
            'exchange': info.get('exchange'),
            'metadata': {
                'shortName': info.get('shortName'),
                'website': info.get('website'),
                'businessSummary': info.get('longBusinessSummary'),
            }
        }
        return data

    @staticmethod
    def fetch_historical_prices(ticker, start_date=None, end_date=None, period='max'):
        """Fetch historical price series."""
        asset = yf.Ticker(ticker)
        if start_date and end_date:
            df = asset.history(start=start_date, end=end_date)
        else:
            df = asset.history(period=period)
        
        # Calculate daily returns
        if not df.empty:
            df['Daily Return'] = df['Close'].pct_change()
            
        return df

    @classmethod
    def sync_asset(cls, ticker):
        """Sync metadata and latest prices for a ticker in the database."""
        # 1. Update metadata
        info_data = cls.fetch_asset_info(ticker)
        asset_obj, created = MarketAsset.objects.update_or_create(
            ticker=ticker,
            defaults=info_data
        )
        
        # 2. Update prices
        last_entry = MarketPriceHistory.objects.filter(asset=asset_obj).order_by('-date').first()
        
        if last_entry:
            start_date = last_entry.date + timedelta(days=1)
            end_date = datetime.now().date()
            if start_date < end_date:
                df = cls.fetch_historical_prices(ticker, start_date=start_date, end_date=end_date)
            else:
                return asset_obj, 0 # Up to date
        else:
            df = cls.fetch_historical_prices(ticker, period='2y') # Get 2 years if new
            
        # 3. Save to DB
        count = 0
        if df is None or df.empty:
            return asset_obj, 0

        # Replace NaN with None for Django DecimalField
        df = df.replace({np.nan: None})

        for date, row in df.iterrows():
            # Skip if Close is None (NaN)
            if row.get('Close') is None:
                continue
                
            MarketPriceHistory.objects.update_or_create(
                asset=asset_obj,
                date=date.date(),
                defaults={
                    'open': row.get('Open'),
                    'high': row.get('High'),
                    'low': row.get('Low'),
                    'close': row.get('Close'),
                    'adjusted_close': row.get('Adj Close', row.get('Close')),
                    'volume': row.get('Volume'),
                    'daily_return': row.get('Daily Return')
                }
            )
            count += 1
            
        return asset_obj, count
