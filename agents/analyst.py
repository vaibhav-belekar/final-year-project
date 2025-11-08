"""
Analyst Agent
Predicts future stock trends using ML models (LSTM/XGBoost)
"""

import numpy as np
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.lstm_model import LSTMPredictor
from data.collector import DataCollector
from typing import Dict, List, Optional


class AnalystAgent:
    """Analyst Agent that predicts stock trends"""
    
    def __init__(self, symbols: List[str] = None):
        """
        Initialize Analyst Agent
        
        Args:
            symbols: List of stock symbols to analyze
        """
        self.symbols = symbols or ['AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMZN']
        self.data_collector = DataCollector(self.symbols)
        self.models = {}
        self.predictions = {}
        
        # Initialize LSTM models for each symbol
        for symbol in self.symbols:
            self.models[symbol] = LSTMPredictor(lookback=60, features=17)
    
    def train_models(self, epochs: int = 30):
        """
        Train prediction models for all symbols
        
        Args:
            epochs: Number of training epochs
        """
        print("[Analyst] Training prediction models...")
        
        for symbol in self.symbols:
            try:
                # Fetch historical data
                df = self.data_collector.fetch_data(symbol, period="1y")
                
                if df.empty:
                    print(f"[Analyst] Warning: No data for {symbol}")
                    continue
                
                # Get features
                features = self.data_collector.get_features(symbol, lookback=60)
                
                if features is None or len(features) < 100:
                    print(f"[Analyst] Warning: Insufficient data for {symbol}")
                    continue
                
                # Train model
                print(f"[Analyst] Training model for {symbol}...")
                self.models[symbol].build_model()
                self.models[symbol].train(features, epochs=epochs)
                
                print(f"[Analyst] Model trained for {symbol}")
            
            except Exception as e:
                print(f"[Analyst] Error training model for {symbol}: {str(e)}")
    
    def analyze(self, symbol: str, market: str = "US") -> Dict[str, any]:
        """
        Analyze a stock and predict its movement
        
        Args:
            symbol: Stock symbol to analyze
            market: Market type ('US' or 'IN')
        
        Returns:
            Dictionary with signal and confidence
        """
        try:
            # Fetch latest data with market parameter
            df = self.data_collector.fetch_data(symbol, period="3mo", interval="1d", market=market)
            
            if df.empty:
                return {"signal": "Neutral", "confidence": 0.5, "error": "No data"}
            
            # Get features for prediction
            features = self.data_collector.get_features(symbol, lookback=60)
            
            if features is None:
                # Use simple prediction if features unavailable
                return self._simple_prediction(df)
            
            # Get model for this symbol (use base symbol for model lookup)
            base_symbol = symbol.replace('.NS', '').replace('.BO', '')
            model = self.models.get(base_symbol) or self.models.get(symbol)
            
            if model is None or not model.is_trained:
                # Use simple heuristic if model not trained
                return self._simple_prediction(df)
            
            # Predict using LSTM
            prediction = model.predict(features)
            
            # Store prediction
            self.predictions[symbol] = prediction
            self.predictions[base_symbol] = prediction  # Also store with base symbol
            
            return prediction
        
        except Exception as e:
            print(f"[Analyst] Error analyzing {symbol}: {str(e)}")
            import traceback
            traceback.print_exc()
            # Return a valid prediction structure even on error
            return {"signal": "Neutral", "confidence": 0.5, "error": str(e)}
    
    def _simple_prediction(self, df) -> Dict[str, any]:
        """Simple prediction based on moving averages if model not trained"""
        if df.empty or len(df) < 2:
            return {"signal": "Neutral", "confidence": 0.5}
        
        current_price = df['Close'].iloc[-1]
        sma_20 = df['SMA_20'].iloc[-1] if 'SMA_20' in df.columns else current_price
        sma_50 = df['SMA_50'].iloc[-1] if 'SMA_50' in df.columns else current_price
        
        # Simple trend detection
        if current_price > sma_20 > sma_50:
            signal = "Up"
            confidence = 0.65
        elif current_price < sma_20 < sma_50:
            signal = "Down"
            confidence = 0.65
        else:
            signal = "Neutral"
            confidence = 0.5
        
        return {"signal": signal, "confidence": confidence}
    
    def analyze_all(self) -> Dict[str, Dict[str, any]]:
        """
        Analyze all symbols
        
        Returns:
            Dictionary mapping symbols to predictions
        """
        results = {}
        
        for symbol in self.symbols:
            results[symbol] = self.analyze(symbol)
            print(f"[Analyst] Predicted {symbol}: {results[symbol]['signal']} (Confidence: {results[symbol]['confidence']:.2f})")
        
        return results
    
    def get_prediction(self, symbol: str) -> Optional[Dict[str, any]]:
        """Get cached prediction for a symbol"""
        return self.predictions.get(symbol)


if __name__ == "__main__":
    # Test the Analyst Agent
    analyst = AnalystAgent(['AAPL', 'TSLA'])
    analyst.train_models(epochs=10)
    predictions = analyst.analyze_all()
    
    for symbol, pred in predictions.items():
        print(f"{symbol}: {pred}")

