import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

// Configure Chart defaults for Dark Mode
Chart.defaults.color = '#888888';
Chart.defaults.borderColor = '#2A2A2A';
Chart.defaults.font.family = '"Inter", sans-serif';
Chart.defaults.font.size = 11;

export function renderCategoryChart(canvasEl, categoryCounts) {
  const categories = Object.keys(categoryCounts);
  const counts = Object.values(categoryCounts);

  const data = {
    labels: categories.map(cat => cat.replace('_', ' ')),
    datasets: [{
      label: 'Issues Count',
      data: counts,
      backgroundColor: '#FFFFFF', // solid white bars
      borderWidth: 0,
      barThickness: 16
    }]
  };

  return new Chart(canvasEl, {
    type: 'bar',
    data: data,
    options: {
      indexAxis: 'y', // Horizontal bars
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111111',
          titleColor: '#FFFFFF',
          bodyColor: '#F0F0F0',
          borderColor: '#2A2A2A',
          borderWidth: 1,
          cornerRadius: 0
        }
      },
      scales: {
        x: {
          grid: { color: '#2A2A2A', drawTicks: false },
          border: { dash: [4, 4] },
          ticks: { color: '#888888' }
        },
        y: {
          grid: { display: false },
          ticks: { color: '#F0F0F0', font: { family: '"Syne", sans-serif', weight: '800' } }
        }
      }
    }
  });
}

export function renderTrendChart(canvasEl, trendData) {
  // trendData structure: { labels: ['Week 1', 'Week 2', ...], values: [4.5, 4.2, ...] }
  const data = {
    labels: trendData.labels,
    datasets: [{
      label: 'Average Resolution (Days)',
      data: trendData.values,
      borderColor: '#FFFFFF', // white line
      borderWidth: 1.5,
      pointBackgroundColor: '#FFFFFF',
      pointBorderColor: '#0A0A0A',
      pointBorderWidth: 1.5,
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: false, // no fill
      tension: 0.1
    }]
  };

  return new Chart(canvasEl, {
    type: 'line',
    data: data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111111',
          titleColor: '#FFFFFF',
          bodyColor: '#F0F0F0',
          borderColor: '#2A2A2A',
          borderWidth: 1,
          cornerRadius: 0
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#888888' }
        },
        y: {
          grid: { color: '#2A2A2A', drawTicks: false },
          border: { dash: [4, 4] },
          ticks: { color: '#888888' },
          min: 0
        }
      }
    }
  });
}
