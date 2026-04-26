// [CHART] Top Products Pie Chart - top 5 by quantity sold
import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const COLORS = [
  'rgba(79, 70, 229, 0.85)',
  'rgba(16, 185, 129, 0.85)',
  'rgba(245, 158, 11, 0.85)',
  'rgba(239, 68, 68, 0.85)',
  'rgba(59, 130, 246, 0.85)',
];

const TopProductsPieChart = ({ data = [] }) => {
  const chartData = {
    labels: data.map((d) => d.product_name),
    datasets: [
      {
        data: data.map((d) => d.total_qty),
        backgroundColor: COLORS,
        borderColor: COLORS.map((c) => c.replace('0.85', '1')),
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { font: { size: 11 }, padding: 12 },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed} units`,
        },
      },
    },
  };

  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        No sales data available
      </div>
    );
  }

  return (
    <div style={{ height: '280px' }}>
      <Pie data={chartData} options={options} />
    </div>
  );
};

export default TopProductsPieChart;
