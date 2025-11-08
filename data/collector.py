"""
Data Collection Module
Fetches stock market data from yfinance and calculates technical indicators
"""

import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import ta


class DataCollector:
    """Collects and processes stock market data"""
    
    def __init__(self, symbols: List[str] = None):
        """
        Initialize data collector
        
        Args:
            symbols: List of stock symbols (e.g., ['AAPL', 'TSLA', 'MSFT'])
        """
        self.symbols = symbols or ['AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMZN']
        self.data_cache = {}
    
    def fetch_data(self, symbol: str, period: str = "1y", interval: str = "1d", market: str = "US") -> pd.DataFrame:
        """
        Fetch historical data for a symbol
        
        Args:
            symbol: Stock symbol
            period: Time period (1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max)
            interval: Data interval (1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo)
            market: Market type ('US' or 'IN' for Indian stocks)
        
        Returns:
            DataFrame with OHLCV data
        """
        try:
            # Add market suffix for Indian stocks
            fetch_symbol = symbol
            if market == "IN" and not symbol.endswith(('.NS', '.BO')):
                fetch_symbol = f"{symbol}.NS"  # Default to NSE
            
            print(f"[DataCollector] Fetching data for {symbol} -> {fetch_symbol} (market: {market}, period: {period}, interval: {interval})")
            ticker = yf.Ticker(fetch_symbol)
            df = ticker.history(period=period, interval=interval)
            
            if df.empty:
                print(f"[DataCollector] Warning: No data fetched for {fetch_symbol}")
                return pd.DataFrame()
            
            print(f"[DataCollector] Successfully fetched {len(df)} rows for {fetch_symbol}")
            
            # Calculate technical indicators
            df = self._add_indicators(df)
            
            # Cache the data with both symbol formats
            self.data_cache[symbol] = df
            if fetch_symbol != symbol:
                self.data_cache[fetch_symbol] = df
            
            return df
        
        except Exception as e:
            print(f"[DataCollector] Error fetching data for {symbol}: {str(e)}")
            import traceback
            traceback.print_exc()
            return pd.DataFrame()
    
    def get_realtime_price(self, symbol: str, market: str = "US") -> Optional[float]:
        """
        Get real-time price for a symbol
        
        Args:
            symbol: Stock symbol
            market: Market type ('US' or 'IN')
        
        Returns:
            Current price or None
        """
        try:
            # Add market suffix for Indian stocks
            fetch_symbol = symbol
            if market == "IN" and not symbol.endswith(('.NS', '.BO')):
                fetch_symbol = f"{symbol}.NS"
            
            print(f"[DataCollector] Fetching real-time price for {symbol} -> {fetch_symbol} (market: {market})")
            ticker = yf.Ticker(fetch_symbol)
            info = ticker.info
            
            if not info or len(info) == 0:
                print(f"[DataCollector] No info returned for {fetch_symbol}")
                return None
            
            current_price = info.get('currentPrice') or info.get('regularMarketPrice') or info.get('previousClose')
            
            if current_price:
                price = float(current_price)
                print(f"[DataCollector] Got price for {fetch_symbol}: {price}")
                return price
            else:
                print(f"[DataCollector] No price found in info for {fetch_symbol}")
                # Try fetching from history as fallback
                try:
                    df = ticker.history(period="1d", interval="1d")
                    if not df.empty:
                        price = float(df['Close'].iloc[-1])
                        print(f"[DataCollector] Got price from history for {fetch_symbol}: {price}")
                        return price
                except:
                    pass
                return None
        except Exception as e:
            print(f"[DataCollector] Error fetching real-time price for {symbol}: {str(e)}")
            import traceback
            traceback.print_exc()
            return None
    
    def get_ohlc_data(self, symbol: str, period: str = "1mo", interval: str = "1d", market: str = "US") -> pd.DataFrame:
        """
        Get OHLC (Open, High, Low, Close) data for candlestick charts
        
        Args:
            symbol: Stock symbol
            period: Time period
            interval: Data interval
            market: Market type ('US' or 'IN')
        
        Returns:
            DataFrame with OHLCV data
        """
        return self.fetch_data(symbol, period=period, interval=interval, market=market)
    
    def _add_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        """Add technical indicators to the dataframe"""
        if df.empty:
            return df
        
        try:
            # RSI (Relative Strength Index)
            df['RSI'] = ta.momentum.RSIIndicator(df['Close']).rsi()
            
            # MACD
            macd = ta.trend.MACD(df['Close'])
            df['MACD'] = macd.macd()
            df['MACD_signal'] = macd.macd_signal()
            df['MACD_diff'] = macd.macd_diff()
            
            # Bollinger Bands
            bollinger = ta.volatility.BollingerBands(df['Close'])
            df['BB_high'] = bollinger.bollinger_hband()
            df['BB_low'] = bollinger.bollinger_lband()
            df['BB_mid'] = bollinger.bollinger_mavg()
            
            # Moving Averages
            df['SMA_20'] = ta.trend.SMAIndicator(df['Close'], window=20).sma_indicator()
            df['SMA_50'] = ta.trend.SMAIndicator(df['Close'], window=50).sma_indicator()
            df['EMA_12'] = ta.trend.EMAIndicator(df['Close'], window=12).ema_indicator()
            df['EMA_26'] = ta.trend.EMAIndicator(df['Close'], window=26).ema_indicator()
            
            # Volume indicators (simple moving average of volume)
            df['Volume_SMA'] = df['Volume'].rolling(window=20).mean()
            
            # ATR (Average True Range) for volatility
            df['ATR'] = ta.volatility.AverageTrueRange(
                df['High'], df['Low'], df['Close']
            ).average_true_range()
            
            # Fill NaN values
            df = df.bfill().ffill()
            
        except Exception as e:
            print(f"Error adding indicators: {str(e)}")
        
        return df
    
    def get_latest_data(self, symbol: str) -> Optional[pd.DataFrame]:
        """Get the latest cached data for a symbol"""
        return self.data_cache.get(symbol)
    
    def fetch_multiple(self, symbols: List[str] = None, period: str = "1y") -> Dict[str, pd.DataFrame]:
        """
        Fetch data for multiple symbols
        
        Args:
            symbols: List of stock symbols
            period: Time period
        
        Returns:
            Dictionary mapping symbols to DataFrames
        """
        symbols = symbols or self.symbols
        data = {}
        
        for symbol in symbols:
            df = self.fetch_data(symbol, period=period)
            if not df.empty:
                data[symbol] = df
        
        return data
    
    def get_features(self, symbol: str, lookback: int = 60) -> Optional[np.ndarray]:
        """
        Extract features for ML model
        
        Args:
            symbol: Stock symbol
            lookback: Number of days to look back
        
        Returns:
            Feature array for the model
        """
        df = self.get_latest_data(symbol)
        if df is None or df.empty:
            return None
        
        # Select relevant features
        feature_cols = [
            'Open', 'High', 'Low', 'Close', 'Volume',
            'RSI', 'MACD', 'MACD_signal', 'MACD_diff',
            'BB_high', 'BB_low', 'BB_mid',
            'SMA_20', 'SMA_50', 'EMA_12', 'EMA_26',
            'ATR'
        ]
        
        # Get available features
        available_cols = [col for col in feature_cols if col in df.columns]
        
        if len(available_cols) == 0:
            return None
        
        # Get last 'lookback' days
        recent_data = df[available_cols].tail(lookback).values
        
        # Normalize features
        if recent_data.shape[0] < lookback:
            # Pad with last value if not enough data
            padding = np.tile(recent_data[-1:], (lookback - recent_data.shape[0], 1))
            recent_data = np.vstack([padding, recent_data])
        
        return recent_data.astype(np.float32)


if __name__ == "__main__":
    # Test the data collector
    collector = DataCollector(['AAPL', 'TSLA'])
    data = collector.fetch_multiple()
    
    for symbol, df in data.items():
        print(f"\n{symbol} data shape: {df.shape}")
        print(f"Columns: {df.columns.tolist()}")
        print(f"\nLatest data:\n{df.tail()}")

