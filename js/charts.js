// KuralSync - Next-Gen Responsive HTML5 Canvas Charts (Fintech & Indic SaaS)
class KuralCharts {
  static setupRetinaCanvas(canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    const width = Math.round(rect.width || canvas.parentElement?.clientWidth || 360);
    const height = Math.round(rect.height || canvas.parentElement?.clientHeight || 220);
    if (width <= 0 || height <= 0) return null;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    if (ctx.setTransform) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else {
      ctx.resetTransform?.();
      ctx.scale(dpr, dpr);
    }
    return { ctx, width, height };
  }

  // Draw 7-Day Sales vs Expense Bar Chart
  static renderWeeklyTrend(canvasId, trendData) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const setup = this.setupRetinaCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;

    const padLeft = 50;
    const padBottom = 32;
    const padTop = 22;
    const padRight = 16;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    ctx.clearRect(0, 0, width, height);

    if (!trendData || trendData.length === 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No weekly transaction trend yet', width / 2, height / 2);
      return;
    }

    let maxVal = 1000;
    trendData.forEach(d => {
      if (d.sales > maxVal) maxVal = d.sales;
      if (d.expenses > maxVal) maxVal = d.expenses;
    });
    maxVal = Math.ceil(maxVal / 500) * 500;

    // Subtle horizontal grid lines & Y labels
    const gridSteps = 4;
    ctx.strokeStyle = '#EDF2F7';
    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';

    for (let i = 0; i <= gridSteps; i++) {
      const y = padTop + (chartH / gridSteps) * i;
      const val = Math.round(maxVal - (maxVal / gridSteps) * i);

      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillText(`₹${val >= 1000 ? (val/1000).toFixed(1) + 'k' : val}`, padLeft - 8, y + 4);
    }

    // Grouped Bars
    const groupCount = trendData.length;
    const groupWidth = chartW / groupCount;
    const barW = Math.max(9, (groupWidth - 16) / 2);

    trendData.forEach((d, idx) => {
      const groupX = padLeft + idx * groupWidth;
      const salesH = Math.max(4, (d.sales / maxVal) * chartH);
      const expH = Math.max(4, (d.expenses / maxVal) * chartH);

      // Sales Bar (Electric Teal Gradient)
      const salesX = groupX + (groupWidth - barW * 2 - 4) / 2;
      const salesY = padTop + chartH - salesH;
      
      const salesGrad = ctx.createLinearGradient(0, salesY, 0, padTop + chartH);
      salesGrad.addColorStop(0, '#00F2FE');
      salesGrad.addColorStop(0.3, '#06D6A0');
      salesGrad.addColorStop(1, '#05B385');
      ctx.fillStyle = salesGrad;
      this.drawRoundedRect(ctx, salesX, salesY, barW, salesH, 4);
      ctx.fill();

      // Expense Bar (Sunset Rose Gradient)
      const expX = salesX + barW + 4;
      const expY = padTop + chartH - expH;
      
      const expGrad = ctx.createLinearGradient(0, expY, 0, padTop + chartH);
      expGrad.addColorStop(0, '#FF6B8B');
      expGrad.addColorStop(0.4, '#EF476F');
      expGrad.addColorStop(1, '#D90429');
      ctx.fillStyle = expGrad;
      this.drawRoundedRect(ctx, expX, expY, barW, expH, 4);
      ctx.fill();

      // X Label
      ctx.fillStyle = '#475569';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, groupX + groupWidth / 2, height - 10);
    });
  }

  // Draw Donut Chart
  static renderDonut(canvasId, dataObject, colorMap, labelsMap = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const setup = this.setupRetinaCanvas(canvas);
    if (!setup) return;
    const { ctx, width, height } = setup;

    ctx.clearRect(0, 0, width, height);

    const keys = Object.keys(dataObject);
    const total = keys.reduce((sum, k) => sum + (dataObject[k] || 0), 0);

    const centerX = width * 0.38;
    const centerY = height / 2;
    const outerRadius = Math.min(centerX - 12, centerY - 12);
    const innerRadius = outerRadius * 0.62;

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data', centerX, centerY + 4);
      return;
    }

    let startAngle = -Math.PI / 2;

    keys.forEach((key, idx) => {
      const val = dataObject[key] || 0;
      if (val === 0) return;
      const sliceAngle = (val / total) * Math.PI * 2;
      const color = colorMap[key] || colorMap[idx % colorMap.length] || '#00B4D8';

      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, startAngle, startAngle + sliceAngle);
      ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      startAngle += sliceAngle;
    });

    // Center Total
    ctx.fillStyle = '#0B132B';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`₹${total >= 1000 ? (total/1000).toFixed(1) + 'k' : total}`, centerX, centerY + 2);
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('TOTAL', centerX, centerY + 16);

    // Legend
    const legendX = width * 0.72;
    let legendY = 28;
    ctx.textAlign = 'left';
    ctx.font = '600 11px system-ui, sans-serif';

    keys.slice(0, 5).forEach((key, idx) => {
      const val = dataObject[key] || 0;
      if (val === 0) return;
      const color = colorMap[key] || colorMap[idx % colorMap.length] || '#00B4D8';
      const label = labelsMap[key] || key;
      const pct = Math.round((val / total) * 100);

      // Rounded indicator
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(legendX - 10, legendY - 3, 5, 0, Math.PI * 2);
      ctx.fill();

      // Label & Percentage
      ctx.fillStyle = '#1E293B';
      const truncated = label.length > 13 ? label.substring(0, 11) + '..' : label;
      ctx.fillText(`${truncated} (${pct}%)`, legendX, legendY);

      legendY += 24;
    });
  }

  // Draw Rounded Rectangles
  static drawRoundedRect(ctx, x, y, width, height, radius) {
    if (height < 2) height = 2;
    if (radius > height / 2) radius = height / 2;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}

// Export to window
if (typeof window !== 'undefined') {
  window.KuralCharts = KuralCharts;
}
