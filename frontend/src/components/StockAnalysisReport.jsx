import React from 'react'
import { motion } from 'framer-motion'
import { 
  X, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  Calendar,
  Brain,
  Shield,
  BarChart3,
  FileText,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'
import RecommendationCard from './RecommendationCard'
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

const StockAnalysisReport = ({ symbol, analysis, investmentAmount, investmentPeriod, onClose }) => {
  if (!analysis || !analysis.success) return null

  const report = analysis.report || {}
  const prediction = report.prediction || {}
  const agentReports = report.agent_reports || {}

  // Generate price projection chart data
  const currentPrice = report.current_price || 0
  const predictedPrice = report.predicted_price || currentPrice
  const priceChange = predictedPrice - currentPrice
  const priceChangePercent = currentPrice > 0 ? (priceChange / currentPrice) * 100 : 0

  // Investment outcome
  const shares = investmentAmount / currentPrice
  const predictedValue = shares * predictedPrice
  const profitLoss = predictedValue - investmentAmount
  const profitLossPercent = (profitLoss / investmentAmount) * 100

  // Generate chart data (projected over period)
  const chartData = []
  const days = parseInt(investmentPeriod)
  for (let i = 0; i <= days; i += Math.max(1, Math.floor(days / 20))) {
    const progress = i / days
    const projectedPrice = currentPrice + (priceChange * progress)
    chartData.push({
      day: i,
      price: projectedPrice,
      value: shares * projectedPrice,
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto border border-gray-200 shadow-xl"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-3 text-gray-900">
              <FileText className="w-6 h-6 text-blue-600" />
              Investment Analysis Report: {symbol}
            </h2>
            <p className="text-gray-600 mt-1">
              Investment: ₹{investmentAmount.toLocaleString()} • Period: {investmentPeriod} days
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Recommendation Card - Show at the top */}
          <RecommendationCard 
            symbol={symbol} 
            market={report.market || 'US'}
          />
          
          {/* Key Predictions */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200"
            >
              <p className="text-gray-600 text-sm mb-2">Current Price</p>
              <p className="text-2xl font-bold text-gray-900">₹{currentPrice.toFixed(2)}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200"
            >
              <p className="text-gray-600 text-sm mb-2">Predicted Price</p>
              <p className="text-2xl font-bold text-gray-900">₹{predictedPrice.toFixed(2)}</p>
              <p className={`text-sm mt-1 ${priceChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)} ({priceChangePercent >= 0 ? '+' : ''}{priceChangePercent.toFixed(2)}%)
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200"
            >
              <p className="text-gray-600 text-sm mb-2">Predicted Value</p>
              <p className="text-2xl font-bold text-gray-900">₹{predictedValue.toFixed(2)}</p>
              <p className="text-sm text-gray-600 mt-1">{shares.toFixed(2)} shares</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className={`bg-gray-50 rounded-lg p-4 border ${
                profitLoss >= 0 ? 'border-green-500/50' : 'border-red-500/50'
              }`}
            >
              <p className="text-gray-600 text-sm mb-2">Expected P/L</p>
              <div className="flex items-center gap-2">
                {profitLoss >= 0 ? (
                  <TrendingUp className="w-5 h-5 text-green-600" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-red-600" />
                )}
                <div>
                  <p className={`text-2xl font-bold ${profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {profitLoss >= 0 ? '+' : ''}₹{profitLoss.toFixed(2)}
                  </p>
                  <p className={`text-sm ${profitLossPercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {profitLossPercent >= 0 ? '+' : ''}{profitLossPercent.toFixed(2)}%
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Price Projection Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-50 rounded-lg p-6 border border-gray-200"
          >
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Price Projection Over {investmentPeriod} Days</h3>
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" label={{ value: 'Days', position: 'insideBottom', offset: -5 }} />
                <YAxis yAxisId="left" stroke="#6b7280" label={{ value: 'Price (₹)', angle: -90, position: 'insideLeft' }} />
                <YAxis yAxisId="right" orientation="right" stroke="#6b7280" label={{ value: 'Value (₹)', angle: 90, position: 'insideRight' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', color: '#374151' }}
                  formatter={(value, name) => {
                    if (name === 'price') return [`₹${value.toFixed(2)}`, 'Price']
                    if (name === 'value') return [`₹${value.toFixed(2)}`, 'Portfolio Value']
                    return [value, name]
                  }}
                />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="price"
                  stroke="#3b82f6"
                  fillOpacity={1}
                  fill="url(#colorPrice)"
                  name="Stock Price"
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="value"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#colorValue)"
                  name="Portfolio Value"
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Agent Reports */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-900">
              <Brain className="w-6 h-6 text-purple-600" />
              Agent Analysis Reports
            </h3>

            {/* Analyst Agent Report */}
            {agentReports.analyst && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-gray-50 rounded-lg p-6 border border-gray-200"
              >
                <div className="flex items-center gap-3 mb-4">
                  <Brain className="w-6 h-6 text-purple-600" />
                  <h4 className="text-lg font-semibold text-gray-900">Analyst Agent Report</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Signal:</span>
                    <span className={`font-semibold ${
                      agentReports.analyst.signal === 'Up' ? 'text-green-600' :
                      agentReports.analyst.signal === 'Down' ? 'text-red-600' :
                      'text-gray-600'
                    }`}>
                      {agentReports.analyst.signal}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Confidence:</span>
                    <span className="font-semibold">{(agentReports.analyst.confidence * 100).toFixed(1)}%</span>
                  </div>
                  {agentReports.analyst.reasoning && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                      <p className="text-sm text-gray-700">{agentReports.analyst.reasoning}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Trader Agent Report */}
            {agentReports.trader && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gray-50 rounded-lg p-6 border border-gray-200"
              >
                <div className="flex items-center gap-3 mb-4">
                  <DollarSign className="w-6 h-6 text-green-600" />
                  <h4 className="text-lg font-semibold text-gray-900">Trader Agent Report</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Recommended Action:</span>
                    <span className={`font-semibold ${
                      agentReports.trader.action === 'Buy' ? 'text-green-600' :
                      agentReports.trader.action === 'Sell' ? 'text-red-600' :
                      'text-gray-600'
                    }`}>
                      {agentReports.trader.action}
                    </span>
                  </div>
                  {agentReports.trader.recommended_shares && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Recommended Shares:</span>
                      <span className="font-semibold">{agentReports.trader.recommended_shares}</span>
                    </div>
                  )}
                  {agentReports.trader.reasoning && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                      <p className="text-sm text-gray-700">{agentReports.trader.reasoning}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Risk Agent Report */}
            {agentReports.risk && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gray-50 rounded-lg p-6 border border-gray-200"
              >
                <div className="flex items-center gap-3 mb-4">
                  <Shield className="w-6 h-6 text-yellow-600" />
                  <h4 className="text-lg font-semibold text-gray-900">Risk Agent Report</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Risk Level:</span>
                    <span className={`font-semibold ${
                      agentReports.risk.risk_level === 'Low' ? 'text-green-600' :
                      agentReports.risk.risk_level === 'Medium' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {agentReports.risk.risk_level}
                    </span>
                  </div>
                  {agentReports.risk.volatility && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Volatility:</span>
                      <span className="font-semibold">{(agentReports.risk.volatility * 100).toFixed(2)}%</span>
                    </div>
                  )}
                  {agentReports.risk.alerts && agentReports.risk.alerts.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {agentReports.risk.alerts.map((alert, idx) => (
                        <div key={idx} className="flex items-start gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded">
                          <AlertCircle className="w-4 h-4 text-yellow-500 mt-0.5" />
                          <p className="text-sm text-yellow-200">{alert}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {agentReports.risk.reasoning && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                      <p className="text-sm text-gray-700">{agentReports.risk.reasoning}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Auditor Agent Report */}
            {agentReports.auditor && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-gray-50 rounded-lg p-6 border border-gray-200"
              >
                <div className="flex items-center gap-3 mb-4">
                  <BarChart3 className="w-6 h-6 text-blue-600" />
                  <h4 className="text-lg font-semibold text-gray-900">Auditor Agent Report</h4>
                </div>
                <div className="space-y-2">
                  {agentReports.auditor.expected_return && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Expected Return:</span>
                      <span className={`font-semibold ${
                        agentReports.auditor.expected_return >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {agentReports.auditor.expected_return >= 0 ? '+' : ''}{agentReports.auditor.expected_return.toFixed(2)}%
                      </span>
                    </div>
                  )}
                  {agentReports.auditor.risk_score && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Risk Score:</span>
                      <span className="font-semibold">{agentReports.auditor.risk_score.toFixed(2)}/10</span>
                    </div>
                  )}
                  {agentReports.auditor.recommendation && (
                    <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="w-5 h-5 text-blue-600 mt-0.5" />
                        <p className="text-sm text-gray-700">{agentReports.auditor.recommendation}</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </div>

          {/* Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-blue-50 border border-blue-200 rounded-lg p-6"
          >
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-gray-900">
              <FileText className="w-5 h-5 text-blue-600" />
              Investment Summary
            </h3>
            <div className="space-y-2 text-sm">
              <p className="text-gray-700">
                Based on the analysis of all agents, investing <span className="font-semibold">₹{investmentAmount.toLocaleString()}</span> in {symbol} 
                for <span className="font-semibold">{investmentPeriod} days</span> is expected to result in:
              </p>
              <div className="mt-4 p-4 bg-white rounded-lg border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Expected Outcome:</span>
                  <span className={`text-xl font-bold ${
                    profitLoss >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {profitLoss >= 0 ? '+' : ''}₹{profitLoss.toFixed(2)} ({profitLossPercent >= 0 ? '+' : ''}{profitLossPercent.toFixed(2)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-gray-600">Final Portfolio Value:</span>
                  <span className="text-lg font-semibold text-gray-900">₹{predictedValue.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default StockAnalysisReport

