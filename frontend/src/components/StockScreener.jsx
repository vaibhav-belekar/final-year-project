import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  BarChart3,
  Brain,
  Search,
  Clock,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { 
  getPredictions, 
  analyzeStockInvestment,
  getHistoricalAnalysis,
  getStocksByMarket,
  getRealtimePrice,
  initializeEcosystem,
  getStatus,
  getCompanyInfo,
  getOHLCData,
  getRecommendation
} from '../services/api'
import StockAnalysisReport from './StockAnalysisReport'
import HistoricalAnalysis from './HistoricalAnalysis'
import CandlestickChart from './CandlestickChart'
import RecommendationCard from './RecommendationCard'
import CompanyInfo from './CompanyInfo'
import StockPriceChart from './StockPriceChart'
import NewsSentiment from './NewsSentiment'
import PortfolioSummary from './PortfolioSummary'
import ComparisonTable from './ComparisonTable'
import AIPrediction from './AIPrediction'
import TradingCall from './TradingCall'

const StockScreener = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedStock, setSelectedStock] = useState(null)
  const [investmentAmount, setInvestmentAmount] = useState('10000')
  const [investmentPeriod, setInvestmentPeriod] = useState('30') // days
  const [analysisResult, setAnalysisResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [market, setMarket] = useState('IN') // 'US' or 'IN'
  const [stockPrices, setStockPrices] = useState({})
  const [showHistorical, setShowHistorical] = useState(false)
  const [showChart, setShowChart] = useState(false)
  const [selectedStockForAnalysis, setSelectedStockForAnalysis] = useState(null)
  const [backendStatus, setBackendStatus] = useState({ connected: false, checking: true, initialized: false })
  const [selectedStockData, setSelectedStockData] = useState(null) // Store detailed stock data for display
  const [priceHistory, setPriceHistory] = useState([])
  const [companyInfo, setCompanyInfo] = useState(null)
  const [predictionMetrics, setPredictionMetrics] = useState(null)

  // Check backend status on mount and periodically
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const status = await getStatus()
        setBackendStatus({ connected: true, initialized: status.initialized || false, checking: false })
      } catch (error) {
        setBackendStatus({ connected: false, initialized: false, checking: false })
      }
    }

    checkBackend()
    // Check every 30 seconds
    const interval = setInterval(checkBackend, 30000)
    return () => clearInterval(interval)
  }, [])

  // Fallback stock lists
  const fallbackStocks = {
    US: ['AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'NVDA', 'NFLX', 'AMD', 'INTC'],
    IN: [
      'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'HDFC', 'SBIN', 'KOTAKBANK', 'AXISBANK', 'INDUSINDBK',
      'INFY', 'WIPRO', 'HCLTECH', 'TECHM', 'LTIM', 'LTTS', 'PERSISTENT', 'MINDTREE',
      'HINDUNILVR', 'ITC', 'NESTLEIND', 'MARICO', 'DABUR', 'BRITANNIA', 'TITAN', 'TATACONSUM',
      'BHARTIARTL', 'RIL', 'MARUTI', 'M&M', 'TATAMOTORS', 'BAJAJ-AUTO', 'HEROMOTOCO', 'EICHERMOT',
      'SUNPHARMA', 'DRREDDY', 'CIPLA', 'LUPIN', 'DIVISLAB', 'BIOCON', 'TORNTPHARM',
      'ONGC', 'IOC', 'BPCL', 'HPCL', 'GAIL', 'ADANIENT', 'ADANIPORTS',
      'LT', 'LARSEN', 'BHEL', 'SIEMENS', 'ABB', 'SCHNEIDER',
      'TATASTEEL', 'JSWSTEEL', 'HINDALCO', 'VEDL', 'NMDC', 'COALINDIA',
      'ULTRACEMCO', 'SHREECEM', 'ACC', 'AMBUJACEM', 'DALBHARAT',
      'NTPC', 'POWERGRID', 'TATAPOWER', 'ADANIPOWER', 'NHPC',
      'DLF', 'GODREJPROP', 'PRESTIGE', 'SOBHA',
      'ZEE', 'SUNTV', 'TV18BRDCST',
      'DMART', 'RELAXO', 'BATAINDIA',
      'UPL', 'RCF', 'GNFC', 'FACT',
      'ASIANPAINT', 'BERGEPAINT', 'PIDILITIND', 'GRASIM', 'ADANIGREEN', 'ADANITRANS'
    ]
  }

  // Available stocks for search (from API or fallback) - initialize with fallback
  const [availableStocks, setAvailableStocks] = useState(fallbackStocks.IN)

  useEffect(() => {
    document.title = 'EquityPandit - Stock Screener & Investment Analyzer'
    
    // Immediately set fallback stocks for the current market
    const fallback = fallbackStocks[market] || fallbackStocks.US
    setAvailableStocks(fallback)
    
    // Load available stocks for search suggestions from API (will update if successful)
    const loadAvailableStocks = async () => {
      try {
        console.log(`[StockScreener] Loading stocks for market: ${market}`)
        const stocksData = await getStocksByMarket(market)
        console.log(`[StockScreener] Received stocks data:`, stocksData)
        
        if (stocksData && stocksData.success && Array.isArray(stocksData.stocks) && stocksData.stocks.length > 0) {
          console.log(`[StockScreener] Setting ${stocksData.stocks.length} stocks from API`)
          setAvailableStocks(stocksData.stocks)
        } else {
          // Keep fallback list if API returns invalid data
          console.warn(`[StockScreener] Invalid API response, keeping fallback stocks for ${market}`)
        }
      } catch (error) {
        console.error('[StockScreener] Error loading stocks:', error)
        // Keep fallback list on error (already set above)
        console.log(`[StockScreener] Using fallback stocks for ${market} due to error`)
      }
    }
    
    loadAvailableStocks()
  }, [market])

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      toast.error('Please enter a stock symbol to search')
      return
    }

    setSearching(true)
    try {
      // Get stock details and price
      const symbol = searchTerm.trim().toUpperCase()
      
      // Fetch real-time price
      let price = null
      try {
        const priceData = await getRealtimePrice(symbol, market)
        if (priceData.success) {
          price = priceData.price || priceData.current_price
        }
      } catch (error) {
        console.error('Error fetching price:', error)
      }

      // Fetch predictions for the symbol - always create prediction from price data
      let prediction = null
      let ohlcDataForPrediction = null
      
      try {
        // First, try to get price data for trend analysis (this is most reliable)
        try {
          ohlcDataForPrediction = await getOHLCData(symbol, '1mo', '1d', market)
          if (ohlcDataForPrediction && ohlcDataForPrediction.success && ohlcDataForPrediction.data && ohlcDataForPrediction.data.length >= 2) {
            const prices = ohlcDataForPrediction.data.map(d => d.close).filter(p => p > 0)
            if (prices.length >= 2) {
              const recentPrice = prices[prices.length - 1]
              const previousPrice = prices[prices.length - 2]
              const change = (recentPrice - previousPrice) / previousPrice
              
              // Update price if not set
              if (!price) {
                price = recentPrice
              }
              
              // Calculate prediction from price trend
              if (change > 0.02) {
                prediction = { signal: 'Up', confidence: Math.min(0.85, 0.6 + Math.abs(change) * 8) }
              } else if (change < -0.02) {
                prediction = { signal: 'Down', confidence: Math.min(0.85, 0.6 + Math.abs(change) * 8) }
              } else {
                prediction = { signal: 'Neutral', confidence: 0.55 }
              }
            } else if (prices.length === 1 && !price) {
              price = prices[0]
              prediction = { signal: 'Neutral', confidence: 0.5 }
            }
          }
        } catch (priceError) {
          console.log('[StockScreener] Could not fetch price data for prediction:', priceError)
        }
        
        // If no prediction from price data, try API predictions (optional)
        if (!prediction) {
          try {
            const predictionsData = await getPredictions(market, 100, 0)
            if (predictionsData && predictionsData.success && predictionsData.predictions) {
              prediction = predictionsData.predictions[symbol] || 
                          predictionsData.predictions[`${symbol}.NS`] ||
                          predictionsData.predictions[`${symbol}.BO`]
            }
          } catch (predError) {
            // Silently fail - will use default
            console.log('[StockScreener] Predictions API failed, using default')
          }
        }
      } catch (error) {
        console.log('[StockScreener] Error in prediction logic:', error)
      }
      
      // Always ensure we have a prediction (default if all methods failed)
      if (!prediction) {
        prediction = { signal: 'Neutral', confidence: 0.5 }
      }

      // Fetch company info (non-blocking)
      getCompanyInfo(symbol, market)
        .then(companyDataResult => {
          if (companyDataResult && companyDataResult.success) {
            setCompanyInfo(companyDataResult)
          }
        })
        .catch(error => {
          console.log('[StockScreener] Company info fetch failed:', error)
        })

      // Fetch price history for chart (reuse data if already fetched)
      if (ohlcDataForPrediction && ohlcDataForPrediction.success && ohlcDataForPrediction.data) {
        // Use the data we already fetched
        const history = ohlcDataForPrediction.data.slice(-180).map(item => ({ // Last 6 months
          date: item.date,
          price: item.close,
          value: item.close
        }))
        setPriceHistory(history)
      } else {
        // Fetch separately if not already available
        getOHLCData(symbol, '6mo', '1d', market)
          .then(ohlcData => {
            if (ohlcData && ohlcData.success && ohlcData.data) {
              const history = ohlcData.data.map(item => ({
                date: item.date,
                price: item.close,
                value: item.close
              }))
              setPriceHistory(history)
            }
          })
          .catch(error => {
            console.log('[StockScreener] Price history fetch failed:', error)
          })
      }

      // Calculate prediction metrics from prediction or price data
      let calculatedExpectedReturn = 0
      let calculatedRisk = 5.0
      
      // Always calculate metrics from prediction if available
      if (prediction && prediction.signal) {
        const confidence = prediction.confidence || 0.5
        if (prediction.signal === 'Up') {
          calculatedExpectedReturn = confidence * 10
        } else if (prediction.signal === 'Down') {
          calculatedExpectedReturn = -confidence * 10
        } else {
          calculatedExpectedReturn = (confidence - 0.5) * 2
        }
        calculatedRisk = 10 - (confidence * 5)
      } else {
        // Try to get from recommendation API as fallback
        try {
          const recommendation = await getRecommendation(symbol, market)
          if (recommendation && recommendation.success && recommendation.expected_return !== undefined) {
            calculatedExpectedReturn = recommendation.expected_return || 0
            calculatedRisk = recommendation.risk || 5.0
          }
        } catch (recError) {
          console.warn('Recommendation API failed, using default values:', recError)
          // Use defaults if API fails
          calculatedExpectedReturn = 0
          calculatedRisk = 5.0
        }
      }
      
      // Calculate Sharpe Ratio
      const sharpeRatio = calculatedExpectedReturn > 0 && calculatedRisk > 0
        ? (calculatedExpectedReturn / calculatedRisk)
        : 0
      
      // Always set prediction metrics, even if values are 0
      setPredictionMetrics({
        expectedReturn: calculatedExpectedReturn,
        risk: calculatedRisk,
        sharpeRatio: sharpeRatio
      })

      // Add to search results if not already there
      const stockData = {
        symbol: symbol,
        price: price,
        timePeriod: investmentPeriod,
        prediction: prediction
      }

      // Check if stock already exists in results
      const existingIndex = searchResults.findIndex(s => s.symbol === symbol)
      if (existingIndex >= 0) {
        // Update existing
        setSearchResults(prev => prev.map((s, idx) => 
          idx === existingIndex ? stockData : s
        ))
      } else {
        // Add new
        setSearchResults(prev => [...prev, stockData])
      }

      // Set as selected stock for detailed view
      setSelectedStockData(stockData)
      setStockPrices(prev => ({ ...prev, [symbol]: price }))
      
      // Show success message (even if some data is missing)
      if (price) {
        toast.success(`Found ${symbol} - ₹${price.toFixed(2)}`)
      } else {
        toast.success(`Found ${symbol}`)
      }
    } catch (error) {
      console.error('Error searching stock:', error)
      // Don't show error if we at least got the symbol - try to continue
      if (searchTerm.trim()) {
        const symbol = searchTerm.trim().toUpperCase()
        // Create minimal stock data
        const minimalStockData = {
          symbol: symbol,
          price: null,
          timePeriod: investmentPeriod,
          prediction: { signal: 'Neutral', confidence: 0.5 }
        }
        setSelectedStockData(minimalStockData)
        setPredictionMetrics({
          expectedReturn: 0,
          risk: 5.0,
          sharpeRatio: 0
        })
        toast.error('Some data unavailable. Please check backend connection.')
      } else {
        toast.error('Failed to search stock. Please try again.')
      }
    } finally {
      setSearching(false)
    }
  }

  const ensureEcosystemInitialized = async (symbolsToInclude = []) => {
    try {
      // Check if backend is reachable first
      let status
      try {
        status = await getStatus()
        console.log('[StockScreener] Backend status:', status)
      } catch (statusError) {
        console.error('Could not check status:', statusError)
        const errorMsg = statusError.message || 'Unknown error'
        if (errorMsg.includes('Network Error') || errorMsg.includes('ECONNREFUSED') || errorMsg.includes('Failed to fetch')) {
          toast.error('Cannot connect to backend server. Please ensure the backend is running on http://localhost:8000')
        } else {
          toast.error(`Cannot connect to backend: ${errorMsg}`)
        }
        return false
      }

      // If already initialized, return true
      if (status && status.initialized) {
        console.log('[StockScreener] Ecosystem already initialized')
        return true
      }

      // Include the symbol being analyzed in initialization (remove .NS/.BO suffix for init)
      const initSymbols = ['AAPL', 'TSLA', 'MSFT', 'GOOGL', 'AMZN']
      symbolsToInclude.forEach(sym => {
        // Remove .NS or .BO suffix if present for initialization
        const baseSymbol = sym.replace(/\.(NS|BO)$/i, '').toUpperCase()
        if (!initSymbols.includes(baseSymbol)) {
          initSymbols.push(baseSymbol)
        }
      })
      
      console.log('[StockScreener] Initializing ecosystem with symbols:', initSymbols)
      toast.loading('Initializing ecosystem... This may take 30-60 seconds', { duration: 60000 })
      
      try {
        const initResult = await initializeEcosystem(initSymbols, 100000)
        toast.dismiss()
        
        if (initResult && initResult.success) {
          toast.success('Ecosystem initialized successfully')
          return true
        } else {
          toast.error('Initialization returned no success. Please try again.')
          return false
        }
      } catch (initError) {
        toast.dismiss()
        console.error('Failed to initialize ecosystem:', initError)
        const errorMsg = initError.response?.data?.detail || initError.message || 'Unknown error'
        
        if (errorMsg.includes('Network Error') || errorMsg.includes('ECONNREFUSED') || errorMsg.includes('Failed to fetch')) {
          toast.error('Cannot connect to backend server. Please ensure the backend is running on http://localhost:8000')
        } else if (errorMsg.includes('timeout')) {
          toast.error('Initialization timed out. The backend may be slow. Please try again.')
        } else {
          toast.error(`Failed to initialize: ${errorMsg}. Please check backend logs.`)
        }
        return false
      }
    } catch (error) {
      toast.dismiss()
      console.error('Unexpected error in ensureEcosystemInitialized:', error)
      const errorMsg = error.message || 'Unknown error'
      if (errorMsg.includes('Network Error') || errorMsg.includes('ECONNREFUSED') || errorMsg.includes('Failed to fetch')) {
        toast.error('Cannot connect to backend server. Please ensure the backend is running on http://localhost:8000')
      } else {
        toast.error(`Error: ${errorMsg}. Please check backend logs.`)
      }
      return false
    }
  }

  const handleAnalyze = async (symbol) => {
    if (!investmentAmount || !investmentPeriod) {
      toast.error('Please enter investment amount and period')
      return
    }

    setLoading(true)
    setSelectedStockForAnalysis(symbol)
    
    try {
      // Ensure ecosystem is initialized with this symbol
      const initialized = await ensureEcosystemInitialized([symbol])
      if (!initialized) {
        setLoading(false)
        return
      }

      // Wait a moment for initialization to complete
      await new Promise(resolve => setTimeout(resolve, 1000))

      const result = await analyzeStockInvestment(
        symbol,
        parseFloat(investmentAmount),
        parseInt(investmentPeriod)
      )
      
      if (result.success) {
        setAnalysisResult(result)
        
        // Update prediction metrics from analysis result
        const report = result.report
        if (report) {
          const profitLossPercent = report.profit_loss_percent || 0
          const riskScore = report.agent_reports?.risk?.volatility 
            ? Math.min(10, report.agent_reports.risk.volatility * 100 * 2)
            : 5.0
          const sharpeRatio = profitLossPercent > 0 && riskScore > 0
            ? (profitLossPercent / riskScore)
            : 0
          
          setPredictionMetrics({
            expectedReturn: profitLossPercent,
            risk: riskScore,
            sharpeRatio: sharpeRatio
          })
        }
        
        toast.success('Analysis completed!')
      } else {
        toast.error('Analysis failed: ' + (result.message || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error analyzing stock:', error)
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to analyze stock'
      if (errorMessage.includes('not initialized') || errorMessage.includes('Ecosystem')) {
        toast.error('Backend not initialized. Please wait a moment and try again.')
      } else if (errorMessage.includes('500') || errorMessage.includes('Internal Server Error')) {
        toast.error('Server error occurred. Please check backend logs and try again.')
      } else {
        toast.error(`Failed to analyze stock: ${errorMessage}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleViewHistorical = async (symbol) => {
    setSelectedStock(symbol)
    
    // Try to ensure ecosystem is initialized, but don't block if it fails
    // Historical analysis can work without full ecosystem initialization
    try {
      const status = await getStatus()
      if (!status.initialized) {
        // Try to initialize, but don't block the UI
        ensureEcosystemInitialized([symbol]).catch(err => {
          console.warn('Ecosystem initialization failed, but proceeding with historical analysis:', err)
        })
      }
    } catch (error) {
      console.warn('Could not check ecosystem status, proceeding anyway:', error)
    }
    
    // Show the modal immediately - it will handle data fetching
    setShowHistorical(true)
  }

  const handleViewChart = async (symbol) => {
    setSelectedStock(symbol)
    
    // Try to ensure ecosystem is initialized, but don't block if it fails
    // Chart can work without full ecosystem initialization
    try {
      const status = await getStatus()
      if (!status.initialized) {
        // Try to initialize, but don't block the UI
        ensureEcosystemInitialized([symbol]).catch(err => {
          console.warn('Ecosystem initialization failed, but proceeding with chart:', err)
        })
      }
    } catch (error) {
      console.warn('Could not check ecosystem status, proceeding anyway:', error)
    }
    
    // Show the modal immediately - it will handle data fetching
    setShowChart(true)
  }

  const handleRemoveFromResults = (symbol) => {
    setSearchResults(prev => prev.filter(s => s.symbol !== symbol))
    setStockPrices(prev => {
      const newPrices = { ...prev }
      delete newPrices[symbol]
      return newPrices
    })
  }

  const filteredSuggestions = React.useMemo(() => {
    if (!searchTerm || searchTerm.length < 1) {
      return []
    }
    
    if (!Array.isArray(availableStocks) || availableStocks.length === 0) {
      console.log('[StockScreener] No available stocks for suggestions')
      return []
    }
    
    const searchLower = searchTerm.toLowerCase().trim()
    const filtered = availableStocks
      .filter(stock => 
        typeof stock === 'string' && stock.toLowerCase().includes(searchLower)
      )
      .slice(0, 5)
    
    console.log(`[StockScreener] Filtered ${filtered.length} suggestions for "${searchTerm}" from ${availableStocks.length} stocks`)
    return filtered
  }, [availableStocks, searchTerm])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 text-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-4xl font-bold flex items-center gap-3 text-gray-900">
              <BarChart3 className="w-10 h-10 text-blue-600" />
              EquityPandit
            </h1>
            {/* Backend Status Indicator */}
            {!backendStatus.checking && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${
                backendStatus.connected 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  backendStatus.connected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                {backendStatus.connected ? 'Backend Connected' : 'Backend Offline'}
              </div>
            )}
          </div>
          <p className="text-gray-600">Search stocks, analyze investments, and predict prices</p>
          {!backendStatus.connected && !backendStatus.checking && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-yellow-800 font-semibold mb-1">⚠️ Backend Server Not Running</p>
              <p className="text-yellow-700 text-sm">
                Please start the backend server on <code className="bg-yellow-100 px-1 rounded">http://localhost:8000</code>.
                Run: <code className="bg-yellow-100 px-1 rounded">cd backend && python api.py</code>
              </p>
            </div>
          )}
        </div>

        {/* Investment Parameters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md p-6 mb-6 border border-gray-200"
        >
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-gray-800">
            <DollarSign className="w-5 h-5 text-green-600" />
            Investment Parameters
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="investment-amount" className="block text-sm font-medium text-gray-700 mb-2">
                Investment Amount (₹)
              </label>
              <input
                id="investment-amount"
                type="number"
                value={investmentAmount}
                onChange={(e) => setInvestmentAmount(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="Enter amount"
                min="100"
              />
            </div>
            <div>
              <label htmlFor="investment-period" className="block text-sm font-medium text-gray-700 mb-2">
                Time Period (Days)
              </label>
              <input
                id="investment-period"
                type="number"
                value={investmentPeriod}
                onChange={(e) => {
                  setInvestmentPeriod(e.target.value)
                  // Update time period for all stocks in results
                  setSearchResults(prev => prev.map(s => ({ ...s, timePeriod: e.target.value })))
                }}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="Enter days"
                min="1"
                max="365"
              />
            </div>
            <div>
              <label htmlFor="market" className="block text-sm font-medium text-gray-700 mb-2">
                Market
              </label>
              <select
                id="market"
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                <option value="IN">NSE (India)</option>
                <option value="US">NYSE/NASDAQ (USA)</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-md p-6 mb-6 border border-gray-200"
        >
          <div className="relative">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder={`Search for a company or stock symbol (e.g., ${market === 'IN' ? 'RELIANCE, TCS' : 'AAPL, TSLA'})`}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                />
                {/* Suggestions dropdown */}
                {searchTerm && filteredSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {filteredSuggestions.map((stock) => (
                      <button
                        key={stock}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setSearchTerm(stock)
                          setTimeout(() => handleSearch(), 100)
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-blue-50 text-gray-700 border-b border-gray-100 last:border-b-0 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Search className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">{stock}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={handleSearch}
                disabled={searching}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg font-semibold text-white transition-colors flex items-center gap-2"
              >
                {searching ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Search
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Main Content Area - Two Column Layout */}
        {selectedStockData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Left Column - Main Content (2/3 width) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Trading Call Card */}
              <TradingCall
                symbol={selectedStockData.symbol}
                currentPrice={selectedStockData.price || stockPrices[selectedStockData.symbol]}
                prediction={selectedStockData.prediction}
                predictionMetrics={predictionMetrics}
                market={market}
              />

              {/* Company Info */}
              <CompanyInfo
                symbol={selectedStockData.symbol}
                market={market}
                expectedReturn={predictionMetrics?.expectedReturn}
                confidence={selectedStockData.prediction?.confidence ? 
                  selectedStockData.prediction.confidence >= 0.7 ? 'High confidence' :
                  selectedStockData.prediction.confidence >= 0.5 ? 'Moderate confidence' :
                  'Low confidence' : null}
              />

              {/* Stock Price Chart */}
              <StockPriceChart
                priceData={priceHistory}
                symbol={selectedStockData.symbol}
              />

              {/* News Sentiment */}
              <NewsSentiment 
                symbol={selectedStockData.symbol}
                onFullAnalyze={handleAnalyze}
                onViewChart={handleViewChart}
              />
            </div>

            {/* Right Column - Sidebar (1/3 width) */}
            <div className="space-y-6">
              {/* Recommendation Card */}
              <RecommendationCard 
                symbol={selectedStockData.symbol} 
                market={market}
                predictionMetrics={predictionMetrics}
                prediction={selectedStockData.prediction}
              />

              {/* AI Prediction */}
              <AIPrediction
                expectedReturn={predictionMetrics?.expectedReturn}
                risk={predictionMetrics?.risk}
                sharpeRatio={predictionMetrics?.sharpeRatio}
              />

              {/* Portfolio Summary */}
              <PortfolioSummary
                symbol={selectedStockData.symbol}
                portfolioValue={parseFloat(investmentAmount) || 100000}
                returnPercent={predictionMetrics?.expectedReturn}
              />

              {/* Comparison Table */}
              <ComparisonTable
                currentSymbol={selectedStockData.symbol}
              />
            </div>
          </div>
        )}

        {/* Search Results Table */}
        {searchResults.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800">Search Results</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Symbol
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Current Price (₹)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time Period (Days)
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Prediction
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {searchResults.map((stock, index) => {
                    const signal = stock.prediction?.signal || 'Neutral'
                    const confidence = (stock.prediction?.confidence || 0) * 100
                    const price = stockPrices[stock.symbol] || stock.price || 'N/A'

                    return (
                      <tr key={stock.symbol} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">{stock.symbol}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {typeof price === 'number' ? `₹${price.toFixed(2)}` : price}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{stock.timePeriod} days</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {stock.prediction ? (
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                signal === 'Up' ? 'bg-green-100 text-green-800' :
                                signal === 'Down' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {signal}
                              </span>
                              <span className="text-xs text-gray-600">
                                {confidence.toFixed(0)}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">No prediction</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleAnalyze(stock.symbol)}
                              disabled={loading && selectedStockForAnalysis === stock.symbol}
                              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 disabled:opacity-50"
                              title="Analyze & Predict"
                            >
                              {loading && selectedStockForAnalysis === stock.symbol ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                  Analyzing...
                                </>
                              ) : (
                                <>
                                  <Brain className="w-3 h-3" />
                                  Analyze
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => handleViewChart(stock.symbol)}
                              className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                              title="View Chart"
                            >
                              <BarChart3 className="w-3 h-3" />
                              Chart
                            </button>
                            <button
                              onClick={() => handleViewHistorical(stock.symbol)}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                              title="Historical Analysis"
                            >
                              <Clock className="w-3 h-3" />
                              History
                            </button>
                            <button
                              onClick={() => handleRemoveFromResults(stock.symbol)}
                              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors"
                              title="Remove"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {searchResults.length === 0 && !searching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16 bg-white rounded-xl shadow-md border border-gray-200"
          >
            <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No stocks searched yet</h3>
            <p className="text-gray-500">Use the search bar above to find and analyze stocks</p>
          </motion.div>
        )}

        {/* Analysis Report Modal */}
        {analysisResult && selectedStockForAnalysis && (
          <StockAnalysisReport
            symbol={selectedStockForAnalysis}
            analysis={analysisResult}
            investmentAmount={parseFloat(investmentAmount)}
            investmentPeriod={parseInt(investmentPeriod)}
            onClose={() => {
              setAnalysisResult(null)
              setSelectedStockForAnalysis(null)
            }}
          />
        )}

        {/* Historical Analysis Modal */}
        {showHistorical && selectedStock && (
          <HistoricalAnalysis
            symbol={selectedStock}
            market={market}
            onClose={() => {
              setShowHistorical(false)
              setSelectedStock(null)
            }}
          />
        )}

        {/* Candlestick Chart Modal */}
        {showChart && selectedStock && (
          <CandlestickChart 
            symbol={selectedStock} 
            market={market}
            isModal={true}
            onClose={() => {
              setShowChart(false)
              setSelectedStock(null)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default StockScreener
