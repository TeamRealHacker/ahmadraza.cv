/* Shared pixel bits for the space scenes (footer, do-not-click rooms). Server-safe. */

export function Satellite() {
  /* 16×9 pixel satellite, crisp edges, colour from the theme */
  return (
    <svg className="fs-sat-svg" viewBox="0 0 16 9" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <g className="fs-panel">
        <rect x="0" y="2" width="5" height="5" /><rect x="11" y="2" width="5" height="5" />
      </g>
      <g className="fs-panel-grid">
        <rect x="0" y="4" width="5" height="1" /><rect x="11" y="4" width="5" height="1" />
        <rect x="2" y="2" width="1" height="5" /><rect x="13" y="2" width="1" height="5" />
      </g>
      <rect className="fs-strut" x="5" y="4" width="1" height="1" /><rect className="fs-strut" x="10" y="4" width="1" height="1" />
      <rect className="fs-body" x="6" y="2" width="4" height="5" />
      <rect className="fs-body-hi" x="6" y="2" width="4" height="1" />
      <rect className="fs-strut" x="8" y="0" width="1" height="2" />
      <rect className="fs-beacon" x="7" y="0" width="1" height="1" />
    </svg>
  );
}
