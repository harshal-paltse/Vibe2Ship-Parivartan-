export function renderPulseLine(container) {
  const styles = `
    .pulse-container {
      width: 100%;
      height: 60px;
      overflow: hidden;
      display: flex;
      align-items: center;
      position: relative;
    }
    .pulse-svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    .pulse-path {
      stroke: var(--accent-white);
      stroke-width: 2;
      fill: none;
      stroke-dasharray: 1200;
      stroke-dashoffset: 1200;
      animation: ekgPulse 3s linear infinite;
    }
    @keyframes ekgPulse {
      0% {
        stroke-dashoffset: 1200;
      }
      50% {
        stroke-dashoffset: 0;
      }
      100% {
        stroke-dashoffset: -1200;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .pulse-path {
        animation: none;
        stroke-dashoffset: 0;
      }
    }
  `;

  // Inject component-specific styles once
  if (!document.getElementById('pulse-line-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'pulse-line-styles';
    styleEl.innerHTML = styles;
    document.head.appendChild(styleEl);
  }

  container.innerHTML = `
    <div class="pulse-container">
      <svg class="pulse-svg" viewBox="0 0 1200 100" preserveAspectRatio="none">
        <path class="pulse-path" d="M 0 50 L 250 50 L 265 15 L 275 85 L 285 45 L 295 55 L 310 50 L 600 50 L 615 10 L 625 90 L 635 40 L 645 60 L 660 50 L 950 50 L 965 20 L 975 80 L 985 48 L 995 52 L 1010 50 L 1200 50" />
      </svg>
    </div>
  `;
}
