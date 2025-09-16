import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface DynamicPriceProps {
  basePrice: number;
  currentPrice: number;
  demand: 'high' | 'low' | 'normal';
}

const formatINR = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const DynamicPrice: React.FC<DynamicPriceProps> = ({ basePrice, currentPrice, demand }) => {
  const priceChange = ((currentPrice - basePrice) / basePrice) * 100;
  const isIncreased = currentPrice > basePrice;

  return (
    <div className="flex items-center gap-2">
      <span className="text-lg font-medium text-purple-600 dark:text-purple-400">
        {formatINR(currentPrice)}
      </span>
      {priceChange !== 0 && (
        <div className={`flex items-center gap-1 text-sm ${
          isIncreased ? 'text-red-500' : 'text-green-500'
        }`}>
          {isIncreased ? (
            <TrendingUp size={16} />
          ) : (
            <TrendingDown size={16} />
          )}
          <span>{Math.abs(priceChange).toFixed(1)}%</span>
        </div>
      )}
      {demand === 'high' && (
        <span className="text-xs px-2 py-1 bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 rounded-full">
          High Demand
        </span>
      )}
      {demand === 'low' && (
        <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full">
          Special Offer
        </span>
      )}
    </div>
  );
};

export default DynamicPrice;