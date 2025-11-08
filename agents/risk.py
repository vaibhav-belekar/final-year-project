"""
Risk Agent
Limits over-exposure and stops loss beyond threshold
Manages portfolio risk and ensures safety
"""

import numpy as np
from typing import Dict, List, Optional
import math


class RiskAgent:
    """Risk Agent that manages portfolio risk"""
    
    def __init__(
        self,
        max_position_size: float = 0.30,  # Max 30% in single stock
        max_loss_threshold: float = 0.10,  # Stop loss at 10% loss
        max_portfolio_risk: float = 0.20,  # Max 20% portfolio risk
        volatility_window: int = 20
    ):
        """
        Initialize Risk Agent
        
        Args:
            max_position_size: Maximum position size as fraction of portfolio
            max_loss_threshold: Maximum loss threshold before stop loss
            max_portfolio_risk: Maximum portfolio risk level
            volatility_window: Window for volatility calculation
        """
        self.max_position_size = max_position_size
        self.max_loss_threshold = max_loss_threshold
        self.max_portfolio_risk = max_portfolio_risk
        self.volatility_window = volatility_window
        
        self.portfolio_history = []
        self.price_history = {}  # {symbol: [prices]}
        self.risk_alerts = []
    
    def evaluate(self, trader_decision: Dict[str, str], portfolio: Dict[str, int], 
                 current_prices: Dict[str, float], portfolio_value: float) -> Dict[str, any]:
        """
        Evaluate risk and adjust trader decisions if needed
        
        Args:
            trader_decision: Dictionary mapping symbols to trader actions
            portfolio: Current portfolio holdings {symbol: shares}
            current_prices: Dictionary mapping symbols to current prices
            portfolio_value: Total portfolio value
        
        Returns:
            Risk-adjusted decisions and alerts
        """
        risk_adjusted_decisions = {}
        alerts = []
        
        # Update price history
        for symbol, price in current_prices.items():
            if symbol not in self.price_history:
                self.price_history[symbol] = []
            self.price_history[symbol].append(price)
            # Keep only recent history
            if len(self.price_history[symbol]) > self.volatility_window * 2:
                self.price_history[symbol] = self.price_history[symbol][-self.volatility_window * 2:]
        
        # Check each decision
        for symbol, action in trader_decision.items():
            if symbol not in current_prices:
                risk_adjusted_decisions[symbol] = action
                continue
            
            price = current_prices[symbol]
            shares = portfolio.get(symbol, 0)
            position_value = shares * price
            
            # Check position size
            if action == "Buy":
                # Calculate proposed position size
                proposed_shares = self._estimate_trade_size(symbol, action, portfolio_value, price)
                proposed_position_value = proposed_shares * price
                position_ratio = (position_value + proposed_position_value) / portfolio_value if portfolio_value > 0 else 0
                
                if position_ratio > self.max_position_size:
                    # Reduce trade size
                    max_allowed_value = portfolio_value * self.max_position_size
                    max_allowed_shares = int((max_allowed_value - position_value) / price)
                    
                    if max_allowed_shares <= 0:
                        action = "Hold"
                        alerts.append(f"High risk in {symbol}: Position size limit reached, blocking trade")
                    else:
                        alerts.append(f"High risk in {symbol}: Reducing exposure by {((position_ratio - self.max_position_size) * 100):.1f}%")
            
            # Check volatility
            volatility = self._calculate_volatility(symbol)
            if volatility > 0.05:  # High volatility (>5%)
                if action == "Buy":
                    alerts.append(f"High volatility in {symbol} ({volatility*100:.1f}%), consider reducing position")
            
            # Check stop loss
            if shares > 0:
                entry_price = self._get_average_entry_price(symbol, portfolio)
                if entry_price > 0:
                    loss_ratio = (entry_price - price) / entry_price
                    
                    if loss_ratio > self.max_loss_threshold:
                        # Trigger stop loss
                        if action != "Sell":
                            action = "Sell"
                            alerts.append(f"Stop loss triggered for {symbol}: Loss {loss_ratio*100:.1f}% exceeds threshold")
            
            # Check portfolio risk
            portfolio_risk = self._calculate_portfolio_risk(portfolio, current_prices, portfolio_value)
            if portfolio_risk > self.max_portfolio_risk:
                if action == "Buy":
                    action = "Hold"
                    alerts.append(f"Portfolio risk ({portfolio_risk*100:.1f}%) exceeds limit, blocking new trades")
            
            risk_adjusted_decisions[symbol] = action
        
        # Store alerts
        if alerts:
            self.risk_alerts.extend(alerts)
            for alert in alerts:
                print(f"[Risk] {alert}")
        
        return {
            "decisions": risk_adjusted_decisions,
            "alerts": alerts,
            "portfolio_risk": self._calculate_portfolio_risk(portfolio, current_prices, portfolio_value),
            "status": "Safe" if not alerts else "Warning"
        }
    
    def _estimate_trade_size(self, symbol: str, action: str, portfolio_value: float, price: float) -> int:
        """Estimate trade size for a symbol"""
        if action != "Buy":
            return 0
        
        # Estimate 20% of capital per trade
        trade_value = portfolio_value * 0.20
        shares = int(trade_value / price)
        
        return shares
    
    def _calculate_volatility(self, symbol: str) -> float:
        """Calculate volatility for a symbol"""
        if symbol not in self.price_history or len(self.price_history[symbol]) < 2:
            return 0.0
        
        prices = np.array(self.price_history[symbol][-self.volatility_window:])
        
        if len(prices) < 2:
            return 0.0
        
        # Calculate returns
        returns = np.diff(prices) / prices[:-1]
        
        # Calculate volatility (standard deviation of returns)
        volatility = np.std(returns)
        
        return float(volatility)
    
    def _get_average_entry_price(self, symbol: str, portfolio: Dict[str, int]) -> float:
        """Get average entry price for a position (simplified)"""
        # In a real system, this would track actual entry prices
        # For now, use recent price history
        if symbol not in self.price_history or len(self.price_history[symbol]) < 5:
            return 0.0
        
        # Use average of first few prices in history as entry
        entry_prices = self.price_history[symbol][:5]
        return float(np.mean(entry_prices))
    
    def _calculate_portfolio_risk(self, portfolio: Dict[str, int], 
                                  current_prices: Dict[str, float], 
                                  portfolio_value: float) -> float:
        """Calculate overall portfolio risk"""
        if portfolio_value == 0:
            return 0.0
        
        total_risk = 0.0
        
        for symbol, shares in portfolio.items():
            if symbol in current_prices:
                position_value = shares * current_prices[symbol]
                position_weight = position_value / portfolio_value
                
                # Calculate volatility for this position
                volatility = self._calculate_volatility(symbol)
                
                # Weighted risk contribution
                total_risk += position_weight * volatility
        
        return float(total_risk)
    
    def calculate_sharpe_ratio(self, returns: List[float], risk_free_rate: float = 0.02) -> float:
        """
        Calculate Sharpe ratio
        
        Args:
            returns: List of portfolio returns
            risk_free_rate: Risk-free rate (annual)
        
        Returns:
            Sharpe ratio
        """
        if not returns or len(returns) < 2:
            return 0.0
        
        returns_array = np.array(returns)
        mean_return = np.mean(returns_array)
        std_return = np.std(returns_array)
        
        if std_return == 0:
            return 0.0
        
        # Annualize (assuming daily returns)
        sharpe = (mean_return - risk_free_rate / 252) / std_return * math.sqrt(252)
        
        return float(sharpe)
    
    def get_risk_alerts(self) -> List[str]:
        """Get recent risk alerts"""
        return self.risk_alerts[-10:]  # Return last 10 alerts
    
    def reset_alerts(self):
        """Reset risk alerts"""
        self.risk_alerts = []


if __name__ == "__main__":
    # Test the Risk Agent
    risk_agent = RiskAgent()
    
    trader_decision = {"AAPL": "Buy", "TSLA": "Sell"}
    portfolio = {"AAPL": 10, "TSLA": 5}
    current_prices = {"AAPL": 150.0, "TSLA": 200.0}
    portfolio_value = 10000.0
    
    result = risk_agent.evaluate(trader_decision, portfolio, current_prices, portfolio_value)
    print(f"\nRisk Evaluation: {result}")

