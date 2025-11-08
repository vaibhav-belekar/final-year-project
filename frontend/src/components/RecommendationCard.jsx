import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react'
import { getRecommendation } from '../services/api'

// Helper function to create recommendation from predictionMetrics
const createRecommendationFromMetrics = (metrics, pred, sym) => {
    const expectedReturn = metrics.expectedReturn || 0
    const risk = metrics.risk || 5.0
    const confidence = pred?.confidence || 0.5
    const signal = pred?.signal || 'Neutral'
    
    const score = expectedReturn - (risk * 0.5)
    let rec, color, reason
    
    if (score > 3 && confidence >= 0.7) {
      rec = "BUY"
      color = "green"
      reason = `High expected return (${expectedReturn.toFixed(2)}%) with moderate risk (${risk.toFixed(1)}/10). Strong confidence (${(confidence * 100).toFixed(0)}%).`
    } else if (score >= 0 && score <= 3) {
      rec = "HOLD"
      color = "yellow"
      reason = `Moderate expected return (${expectedReturn.toFixed(2)}%) with acceptable risk (${risk.toFixed(1)}/10). Consider monitoring.`
    } else {
      rec = "AVOID"
      color = "red"
      reason = `Low or negative expected return (${expectedReturn.toFixed(2)}%) with high risk (${risk.toFixed(1)}/10). Unfavorable conditions.`
    }
    
    return {
      success: true,
      symbol: sym,
      recommendation: rec,
      reason: reason,
      color: color,
      score: parseFloat(score.toFixed(2)),
      expected_return: parseFloat(expectedReturn.toFixed(2)),
      risk: parseFloat(risk.toFixed(1)),
      confidence: parseFloat((confidence * 100).toFixed(1)),
      signal: signal
    }
  }

// Helper function to create recommendation from prediction only
const createRecommendationFromPrediction = (pred, sym) => {
    const confidence = pred.confidence || 0.5
    const signal = pred.signal || 'Neutral'
    
    let expectedReturn = 0
    if (signal === 'Up') {
      expectedReturn = confidence * 10
    } else if (signal === 'Down') {
      expectedReturn = -confidence * 10
    } else {
      expectedReturn = (confidence - 0.5) * 2
    }
    
    const risk = 10 - (confidence * 5)
    const score = expectedReturn - (risk * 0.5)
    
    let rec, color, reason
    if (score > 3 && confidence >= 0.7) {
      rec = "BUY"
      color = "green"
    } else if (score >= 0 && score <= 3) {
      rec = "HOLD"
      color = "yellow"
    } else {
      rec = "AVOID"
      color = "red"
    }
    
    reason = `Based on ${signal} signal with ${(confidence * 100).toFixed(0)}% confidence. Expected return: ${expectedReturn.toFixed(2)}%, Risk: ${risk.toFixed(1)}/10.`
    
    return {
      success: true,
      symbol: sym,
      recommendation: rec,
      reason: reason,
      color: color,
      score: parseFloat(score.toFixed(2)),
      expected_return: parseFloat(expectedReturn.toFixed(2)),
      risk: parseFloat(risk.toFixed(1)),
      confidence: parseFloat((confidence * 100).toFixed(1)),
      signal: signal
    }
  }

const RecommendationCard = ({ symbol, market = 'US', onRecommendationChange, predictionMetrics, prediction }) => {
  const [recommendation, setRecommendation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    if (!symbol) {
      setLoading(false)
      return
    }

    const fetchRecommendation = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await getRecommendation(symbol, market)
        if (result && result.success && result.expected_return !== undefined && result.recommendation) {
          setRecommendation(result)
          if (onRecommendationChange) {
            onRecommendationChange(result)
          }
        } else {
          // Create recommendation from predictionMetrics or prediction
          if (predictionMetrics && predictionMetrics.expectedReturn !== undefined) {
            const calculatedRec = createRecommendationFromMetrics(predictionMetrics, prediction, symbol)
            setRecommendation(calculatedRec)
          } else if (prediction && prediction.signal) {
            const calculatedRec = createRecommendationFromPrediction(prediction, symbol)
            setRecommendation(calculatedRec)
          } else {
            // Still create a default recommendation
            const defaultRec = createRecommendationFromPrediction({ signal: 'Neutral', confidence: 0.5 }, symbol)
            setRecommendation(defaultRec)
          }
        }
      } catch (err) {
        console.error('Error fetching recommendation:', err)
        // Try to create from predictionMetrics or prediction
        if (predictionMetrics && predictionMetrics.expectedReturn !== undefined) {
          const calculatedRec = createRecommendationFromMetrics(predictionMetrics, prediction, symbol)
          setRecommendation(calculatedRec)
        } else if (prediction && prediction.signal) {
          const calculatedRec = createRecommendationFromPrediction(prediction, symbol)
          setRecommendation(calculatedRec)
        } else {
          // Create default recommendation instead of error
          const defaultRec = createRecommendationFromPrediction({ signal: 'Neutral', confidence: 0.5 }, symbol)
          setRecommendation(defaultRec)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchRecommendation()
  }, [symbol, market, onRecommendationChange, predictionMetrics, prediction])

  if (!symbol) return null

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white rounded-xl shadow-md p-6 border border-gray-200"
      >
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">Analyzing recommendation...</p>
        </div>
      </motion.div>
    )
  }

  if (error || !recommendation) {
    // Show a default HOLD recommendation instead of error
    const defaultRecommendation = {
      recommendation: "HOLD",
      reason: error 
        ? "Unable to fetch recommendation data. Please try analyzing the stock first." 
        : "Recommendation data unavailable. Please analyze the stock first.",
      color: "yellow",
      score: 0.0,
      expected_return: 0.0,
      risk: 5.0,
      confidence: 50.0,
      signal: "Neutral"
    }
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-yellow-50 border-yellow-200 rounded-xl shadow-lg p-6 border-2"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-yellow-100">
            <AlertTriangle className="w-6 h-6 text-yellow-600" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-yellow-800">⚠️ {defaultRecommendation.recommendation}</h3>
            <p className="text-sm opacity-75 mt-1">{symbol}</p>
          </div>
        </div>
        <p className="text-base font-medium mb-4 leading-relaxed text-yellow-800">
          {defaultRecommendation.reason}
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-yellow-300">
          <div>
            <p className="text-xs opacity-75 mb-1">Expected Return</p>
            <p className="text-lg font-bold">N/A</p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Risk Level</p>
            <p className="text-lg font-bold">N/A</p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Confidence</p>
            <p className="text-lg font-bold">N/A</p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Signal</p>
            <p className="text-lg font-bold">N/A</p>
          </div>
        </div>
      </motion.div>
    )
  }

  const { recommendation: rec, reason, color, score, expected_return, risk, confidence, signal } = recommendation

  // Determine styling based on recommendation
  const colorClasses = {
    green: 'bg-green-50 border-green-200 text-green-800',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    red: 'bg-red-50 border-red-200 text-red-800'
  }

  const iconClasses = {
    green: 'text-green-600',
    yellow: 'text-yellow-600',
    red: 'text-red-600'
  }

  const bgClasses = {
    green: 'bg-green-100',
    yellow: 'bg-yellow-100',
    red: 'bg-red-100'
  }

  const Icon = rec === 'BUY' ? CheckCircle2 : rec === 'HOLD' ? AlertTriangle : XCircle
  const emoji = rec === 'BUY' ? '✅' : rec === 'HOLD' ? '⚠️' : '❌'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        className={`rounded-xl shadow-lg p-6 border-2 ${colorClasses[color]} relative`}
      >
        {/* Header with icon and recommendation */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${bgClasses[color]}`}>
              <Icon className={`w-6 h-6 ${iconClasses[color]}`} />
            </div>
            <div>
              <h3 className="text-2xl font-bold">
                {emoji} {rec}
              </h3>
              <p className="text-sm opacity-75 mt-1">{symbol}</p>
            </div>
          </div>
          
          {/* Info tooltip trigger */}
          <div className="relative">
            <button
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="p-1 rounded-full hover:bg-white/20 transition-colors"
            >
              <Info className="w-5 h-5 opacity-60" />
            </button>
            
            {/* Tooltip */}
            <AnimatePresence>
              {showTooltip && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute right-0 top-8 w-64 bg-gray-900 text-white text-xs rounded-lg p-3 shadow-xl z-50"
                >
                  <p className="font-semibold mb-2">Recommendation Logic:</p>
                  <ul className="space-y-1 list-disc list-inside text-gray-300">
                    <li>Score = Expected Return - (Risk × 0.5)</li>
                    <li>BUY: Score &gt; 3 and Confidence ≥ 70%</li>
                    <li>HOLD: 0 ≤ Score ≤ 3</li>
                    <li>AVOID: Score &lt; 0</li>
                  </ul>
                  <div className="mt-2 pt-2 border-t border-gray-700">
                    <p className="text-gray-400">
                      Current: Score {typeof score === 'number' ? score.toFixed(2) : score}, 
                      Return {typeof expected_return === 'number' ? expected_return.toFixed(2) : expected_return}%, 
                      Risk {typeof risk === 'number' ? risk.toFixed(1) : risk}/10, 
                      Confidence {typeof confidence === 'number' ? confidence.toFixed(1) : confidence}%
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Reason message */}
        <p className="text-base font-medium mb-4 leading-relaxed">
          {reason}
        </p>

        {/* Metrics grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-current/20">
          <div>
            <p className="text-xs opacity-75 mb-1">Expected Return</p>
            <p className="text-lg font-bold">
              {typeof expected_return === 'number' 
                ? `${expected_return >= 0 ? '+' : ''}${Number(expected_return).toFixed(2)}%`
                : `${expected_return}%`}
            </p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Risk Level</p>
            <p className="text-lg font-bold">
              {typeof risk === 'number' ? Number(risk).toFixed(1) : risk}/10
            </p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Confidence</p>
            <p className="text-lg font-bold">
              {typeof confidence === 'number' ? Number(confidence).toFixed(1) : confidence}%
            </p>
          </div>
          <div>
            <p className="text-xs opacity-75 mb-1">Signal</p>
            <p className="text-lg font-bold">{signal || 'Neutral'}</p>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

export default RecommendationCard

