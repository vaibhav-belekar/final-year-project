import React from 'react'
import { motion } from 'framer-motion'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

const StockPriceChart = ({ priceData, symbol }) => {
  // Transform data for chart if needed
  const chartData = priceData?.map(item => ({
    date: item.date || item.time,
    price: item.price || item.close || item.value,
    value: item.value || item.price || item.close
  })) || []

  // Generate sample data if no data provided
  const sampleData = React.useMemo(() => {
    if (chartData.length > 0) return chartData
    
    // Generate sample data points
    const data = []
    const basePrice = 2400
    const now = new Date()
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      const variation = Math.sin(i * 0.2) * 100 + (30 - i) * 5
      data.push({
        date: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        price: basePrice + variation,
        value: basePrice + variation
      })
    }
    return data
  }, [chartData])

  const currentPrice = sampleData[sampleData.length - 1]?.price || 0
  const previousPrice = sampleData[sampleData.length - 2]?.price || currentPrice
  const change = currentPrice - previousPrice
  const changePercent = previousPrice > 0 ? (change / previousPrice) * 100 : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-white rounded-xl shadow-md p-6 border border-gray-200"
    >
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Stock Price</h3>
        <div className="flex items-center gap-4">
          <span className="text-2xl font-bold text-gray-900">₹{currentPrice.toFixed(2)}</span>
          <span className={`text-sm font-semibold ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%)
          </span>
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={sampleData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280"
            tick={{ fill: '#6b7280', fontSize: 12 }}
          />
          <YAxis 
            stroke="#6b7280"
            tick={{ fill: '#6b7280', fontSize: 12 }}
            domain={['dataMin - 50', 'dataMax + 50']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '8px'
            }}
            formatter={(value) => [`₹${value.toFixed(2)}`, 'Price']}
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  )
}

export default StockPriceChart

