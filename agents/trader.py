"""
Trader Agent
Decides "Buy / Hold / Sell" based on analyst's prediction
Uses reinforcement learning to optimize decisions
"""

import numpy as np
from typing import Dict, List, Optional, Tuple
from datetime import datetime
import random


class TraderAgent:
    """Trader Agent that makes buy/sell/hold decisions"""
    
    def __init__(self, initial_capital: float = 100000.0, transaction_cost: float = 0.001):
        """
        Initialize Trader Agent
        
        Args:
            initial_capital: Starting capital
            transaction_cost: Transaction cost as fraction (0.001 = 0.1%)
        """
        self.initial_capital = initial_capital
        self.capital = initial_capital
        self.transaction_cost = transaction_cost
        self.portfolio = {}  # {symbol: shares}
        self.prices = {}  # {symbol: last_price}
        self.trade_history = []
        self.total_trades = 0
        self.successful_trades = 0
        
        # RL parameters
        self.learning_rate = 0.1
        self.exploration_rate = 0.2
        self.q_table = {}  # Simple Q-table for RL
    
    def process(self, analyst_signals: Dict[str, Dict[str, any]], current_prices: Dict[str, float]) -> Dict[str, str]:
        """
        Process analyst signals and make trading decisions
        
        Args:
            analyst_signals: Dictionary mapping symbols to analyst predictions
            current_prices: Dictionary mapping symbols to current prices
        
        Returns:
            Dictionary mapping symbols to actions ('Buy', 'Sell', 'Hold')
        """
        decisions = {}
        self.prices = current_prices
        
        for symbol, signal_data in analyst_signals.items():
            if symbol not in current_prices:
                decisions[symbol] = "Hold"
                continue
            
            signal = signal_data.get("signal", "Neutral")
            confidence = signal_data.get("confidence", 0.5)
            current_price = current_prices[symbol]
            
            # Make decision based on signal and confidence
            decision = self._make_decision(symbol, signal, confidence, current_price)
            decisions[symbol] = decision
            
            # Log decision
            print(f"[Trader] Decision for {symbol}: {decision} (Signal: {signal}, Confidence: {confidence:.2f})")
        
        return decisions
    
    def _make_decision(self, symbol: str, signal: str, confidence: float, price: float) -> str:
        """
        Make trading decision using RL and rules
        
        Args:
            symbol: Stock symbol
            signal: Analyst signal ('Up', 'Down', 'Neutral')
            confidence: Confidence level (0-1)
            price: Current stock price
        
        Returns:
            Action: 'Buy', 'Sell', or 'Hold'
        """
        # High confidence threshold
        high_confidence_threshold = 0.75
        
        # Get current position
        shares = self.portfolio.get(symbol, 0)
        
        # RL-based decision with exploration
        if random.random() < self.exploration_rate:
            # Exploration: random action
            action = random.choice(['Buy', 'Sell', 'Hold'])
        else:
            # Exploitation: use learned policy
            action = self._rl_decision(symbol, signal, confidence, shares)
        
        # Apply risk constraints
        if action == "Buy" and shares > 0:
            # Already holding, don't buy more
            action = "Hold"
        elif action == "Sell" and shares == 0:
            # Nothing to sell
            action = "Hold"
        
        # Update Q-table based on decision
        self._update_q_table(symbol, signal, confidence, action)
        
        return action
    
    def _rl_decision(self, symbol: str, signal: str, confidence: float, shares: int) -> str:
        """Make decision using reinforcement learning"""
        state = f"{signal}_{'holding' if shares > 0 else 'empty'}"
        
        # Get Q-values for this state
        if state not in self.q_table:
            self.q_table[state] = {'Buy': 0.0, 'Sell': 0.0, 'Hold': 0.0}
        
        q_values = self.q_table[state]
        
        # Adjust Q-values based on confidence
        if signal == "Up" and confidence > 0.75:
            q_values['Buy'] += confidence
        elif signal == "Down" and confidence > 0.75:
            q_values['Sell'] += confidence
        
        # Choose action with highest Q-value
        action = max(q_values, key=q_values.get)
        
        return action
    
    def _update_q_table(self, symbol: str, signal: str, confidence: float, action: str):
        """Update Q-table based on action and outcome"""
        state = f"{signal}_{'holding' if self.portfolio.get(symbol, 0) > 0 else 'empty'}"
        
        if state not in self.q_table:
            self.q_table[state] = {'Buy': 0.0, 'Sell': 0.0, 'Hold': 0.0}
        
        # Reward based on confidence
        reward = confidence if action != "Hold" else 0.1
        
        # Update Q-value
        self.q_table[state][action] += self.learning_rate * reward
    
    def execute_trade(self, symbol: str, action: str, quantity: int = None, price: float = None) -> Dict[str, any]:
        """
        Execute a trade
        
        Args:
            symbol: Stock symbol
            action: 'Buy', 'Sell', or 'Hold'
            quantity: Number of shares (if None, calculates based on capital)
            price: Stock price (if None, uses current price)
        
        Returns:
            Trade result dictionary
        """
        if action == "Hold":
            return {"action": "Hold", "symbol": symbol, "shares": 0, "cost": 0}
        
        if price is None:
            price = self.prices.get(symbol, 0)
        
        if price == 0:
            return {"action": "Hold", "symbol": symbol, "shares": 0, "cost": 0, "error": "No price"}
        
        current_shares = self.portfolio.get(symbol, 0)
        
        if action == "Buy":
            if quantity is None:
                # Calculate quantity based on available capital
                available_capital = self.capital * 0.2  # Use 20% of capital per trade
                quantity = int(available_capital / price)
            
            if quantity <= 0:
                return {"action": "Hold", "symbol": symbol, "shares": 0, "cost": 0}
            
            cost = quantity * price * (1 + self.transaction_cost)
            
            if cost > self.capital:
                # Not enough capital
                quantity = int(self.capital / (price * (1 + self.transaction_cost)))
                cost = quantity * price * (1 + self.transaction_cost)
            
            if quantity > 0:
                self.portfolio[symbol] = current_shares + quantity
                self.capital -= cost
                self.total_trades += 1
                
                trade = {
                    "action": "Buy",
                    "symbol": symbol,
                    "shares": quantity,
                    "price": price,
                    "cost": cost,
                    "timestamp": datetime.now()
                }
                self.trade_history.append(trade)
                
                print(f"[Trader] Executed Buy Order: {quantity} shares of {symbol} at ${price:.2f}")
                return trade
        
        elif action == "Sell":
            if current_shares == 0:
                return {"action": "Hold", "symbol": symbol, "shares": 0, "cost": 0}
            
            if quantity is None:
                quantity = current_shares
            
            quantity = min(quantity, current_shares)
            revenue = quantity * price * (1 - self.transaction_cost)
            
            self.portfolio[symbol] = current_shares - quantity
            self.capital += revenue
            self.total_trades += 1
            
            trade = {
                "action": "Sell",
                "symbol": symbol,
                "shares": quantity,
                "price": price,
                "revenue": revenue,
                "timestamp": datetime.now()
            }
            self.trade_history.append(trade)
            
            print(f"[Trader] Executed Sell Order: {quantity} shares of {symbol} at ${price:.2f}")
            return trade
        
        return {"action": "Hold", "symbol": symbol, "shares": 0, "cost": 0}
    
    def get_portfolio_value(self, current_prices: Dict[str, float]) -> float:
        """
        Calculate total portfolio value
        
        Args:
            current_prices: Dictionary mapping symbols to current prices
        
        Returns:
            Total portfolio value
        """
        portfolio_value = self.capital
        
        for symbol, shares in self.portfolio.items():
            if symbol in current_prices:
                portfolio_value += shares * current_prices[symbol]
        
        return portfolio_value
    
    def get_portfolio(self) -> Dict[str, int]:
        """Get current portfolio holdings"""
        return self.portfolio.copy()
    
    def get_trade_history(self) -> List[Dict]:
        """Get trade history"""
        return self.trade_history.copy()


if __name__ == "__main__":
    # Test the Trader Agent
    trader = TraderAgent(initial_capital=100000.0)
    
    # Simulate analyst signals
    analyst_signals = {
        "AAPL": {"signal": "Up", "confidence": 0.83},
        "TSLA": {"signal": "Down", "confidence": 0.71}
    }
    
    current_prices = {
        "AAPL": 150.0,
        "TSLA": 200.0
    }
    
    decisions = trader.process(analyst_signals, current_prices)
    print(f"\nDecisions: {decisions}")

