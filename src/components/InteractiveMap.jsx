import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import StatusBadge from './StatusBadge';
import { Layers, Key, Check } from 'lucide-react';

// Priority Colors
const PRIORITY_COLORS = {
  High: '#A62626',
  Medium: '#9A6216',
  Low: '#2C6E49',
  Provisional: '#486581'
};

// Available Tile Providers
const TILE_PROVIDERS = {
  osm: {
    name: 'OpenStreetMap (Standard)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  },
  carto_voyager: {
    name: 'CartoDB Voyager (Modern Minimal)',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19
  },
  carto_light: {
    name: 'CartoDB Positron (Clean Light)',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19
  },
  satellite: {
    name: 'Esri World Imagery (Satellite)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    maxZoom: 18
  },
  mapbox: {
    name: 'Mapbox Streets (Requires API Token)',
    url: 'https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token={accessToken}',
    attribution: '&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>',
    maxZoom: 19
  }
};

export default function InteractiveMap({
  wells = [],
  floodZones = [],
  height = '500px',
  onSelectWell = null,
  initialCenter = [-6.185, 106.825],
  initialZoom = 12,
  showControls = true
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const currentTileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const floodZonesLayerRef = useRef(null);

  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [showFloodZones, setShowFloodZones] = useState(true);
  const [activeTileKey, setActiveTileKey] = useState(() => {
    return localStorage.getItem('resapwatch_map_tile') || 'osm';
  });
  const [mapboxToken, setMapboxToken] = useState(() => {
    return localStorage.getItem('resapwatch_mapbox_token') || '';
  });
  const [showApiModal, setShowApiModal] = useState(false);
  const [tempToken, setTempToken] = useState(mapboxToken);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Fix default leaflet icons safely
    try {
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
      });
    } catch (e) {
      // ignore
    }

    if (mapContainerRef.current._leaflet_id) {
      mapContainerRef.current._leaflet_id = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    floodZonesLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;

    // Trigger map invalidation to handle full container dimensions
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handle Tile Provider Switch (OpenStreetMap, Carto, Esri Satellite, Mapbox API)
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (currentTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(currentTileLayerRef.current);
    }

    const provider = TILE_PROVIDERS[activeTileKey] || TILE_PROVIDERS.osm;
    let url = provider.url;

    if (activeTileKey === 'mapbox') {
      if (!mapboxToken) {
        // Fallback to OSM if token is empty
        const fallback = TILE_PROVIDERS.osm;
        const fallbackLayer = L.tileLayer(fallback.url, {
          attribution: fallback.attribution,
          maxZoom: fallback.maxZoom
        }).addTo(mapInstanceRef.current);
        currentTileLayerRef.current = fallbackLayer;
        return;
      }
      url = url.replace('{accessToken}', mapboxToken.trim());
    }

    const tileLayer = L.tileLayer(url, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
      subdomains: 'abc'
    }).addTo(mapInstanceRef.current);

    currentTileLayerRef.current = tileLayer;
    localStorage.setItem('resapwatch_map_tile', activeTileKey);
  }, [activeTileKey, mapboxToken]);

  // Update flood zone overlays
  useEffect(() => {
    if (!mapInstanceRef.current || !floodZonesLayerRef.current) return;
    floodZonesLayerRef.current.clearLayers();

    if (!showFloodZones) return;

    const ZONE_GEO = {
      'Koridor Cengkareng - Kalideres': { lat: -6.155, lng: 106.735, radius: 2500, color: '#A62626' },
      'Pesisir Penjaringan - Muara Baru': { lat: -6.122, lng: 106.795, radius: 2800, color: '#A62626' },
      'Bantaran Kampung Melayu - Cawang': { lat: -6.228, lng: 106.865, radius: 2200, color: '#A62626' },
      'Cipinang Melayu - Makasar Basin': { lat: -6.248, lng: 106.902, radius: 2100, color: '#A62626' },
      'Kemayoran Eks Bandara': { lat: -6.158, lng: 106.852, radius: 2000, color: '#9A6216' },
      'Tebet - Pancoran Corridor': { lat: -6.238, lng: 106.851, radius: 1800, color: '#2C6E49' }
    };

    floodZones.forEach((zone) => {
      const geo = ZONE_GEO[zone.zoneName];
      if (geo) {
        const circle = L.circle([geo.lat, geo.lng], {
          radius: geo.radius,
          color: geo.color,
          fillColor: geo.color,
          fillOpacity: 0.12,
          weight: 1.5,
          dashArray: '4, 6'
        });

        circle.bindTooltip(
          `<strong>${zone.zoneName}</strong><br/>Risk Level: ${zone.riskLevel} (${zone.vulnerabilityScore}/100)`,
          { direction: 'top', className: 'text-xs font-body' }
        );

        circle.addTo(floodZonesLayerRef.current);
      }
    });
  }, [floodZones, showFloodZones]);

  // Update Well Markers based on filter
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    const filteredWells = wells.filter((w) => {
      if (priorityFilter === 'ALL') return true;
      return w.priorityLevel === priorityFilter;
    });

    filteredWells.forEach((well) => {
      const [lat, lng] = well.coordinates;
      const color = PRIORITY_COLORS[well.priorityLevel] || '#486581';
      const isBlocked = well.currentCondition === 'Visible Blockage';

      const customIcon = L.divIcon({
        className: 'custom-well-pin',
        html: `
          <div style="
            background-color: ${color};
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 2.5px solid #FAFAF6;
            box-shadow: 0 3px 6px rgba(41, 52, 47, 0.35);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FAFAF6;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            position: relative;
          ">
            ${isBlocked ? '!' : '✓'}
            ${isBlocked ? `<span style="
              position: absolute;
              top: -3px;
              right: -3px;
              width: 10px;
              height: 10px;
              background-color: #A62626;
              border-radius: 50%;
              border: 1.5px solid #FAFAF6;
            "></span>` : ''}
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 font-body text-xs min-w-[210px] text-darktext';
      popupContent.innerHTML = `
        <div style="font-size: 10px; color: #7A6B58; margin-bottom: 2px;">${well.code} • ${well.district}</div>
        <div style="font-weight: 700; font-family: 'Space Grotesk', sans-serif; font-size: 13px; margin-bottom: 6px;">${well.name}</div>
        <div style="display: flex; gap: 4px; margin-bottom: 6px; flex-wrap: wrap;">
          <span style="background: ${isBlocked ? '#FBE8E8' : '#EBF3EC'}; color: ${isBlocked ? '#A62626' : '#2C6E49'}; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 10px;">${well.currentCondition}</span>
          <span style="background: #E9EDE2; color: #29342F; padding: 2px 6px; border-radius: 4px; font-size: 10px;">Priority: ${well.priorityLevel}</span>
        </div>
        <div style="font-size: 11px; color: #29342F; opacity: 0.85; margin-bottom: 8px; line-height: 1.4;">
          ${well.notes || 'No recent notes.'}
        </div>
        <button id="btn-view-well-${well.id}" style="
          width: 100%;
          background: #29342F;
          color: #FAFAF6;
          border: none;
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
        ">
          View Detailed Record
        </button>
      `;

      marker.bindPopup(popupContent);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-view-well-${well.id}`);
        if (btn) {
          btn.onclick = () => {
            if (onSelectWell) onSelectWell(well);
          };
        }
      });

      marker.addTo(markersLayerRef.current);
    });
  }, [wells, priorityFilter, onSelectWell]);

  const saveMapboxToken = (e) => {
    e.preventDefault();
    setMapboxToken(tempToken);
    localStorage.setItem('resapwatch_mapbox_token', tempToken.trim());
    if (tempToken.trim()) {
      setActiveTileKey('mapbox');
    }
    setShowApiModal(false);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-900/10 shadow-xs">
      {/* Map Filter Controls Bar */}
      {showControls && (
        <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur-md p-2 rounded-xl border border-slate-200 shadow-md pointer-events-auto">
            <span className="text-xs font-semibold text-slate-500 px-1 font-heading">
              Priority:
            </span>
            {['ALL', 'High', 'Medium', 'Low', 'Provisional'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setPriorityFilter(lvl)}
                className={`px-2.5 py-1 text-xs rounded-lg font-semibold transition-all ${
                  priorityFilter === lvl
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}

            <div className="h-4 w-px bg-slate-200 mx-1" />

            <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none px-1 font-medium">
              <input
                type="checkbox"
                checked={showFloodZones}
                onChange={(e) => setShowFloodZones(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <span>Flood Risk Zones</span>
            </label>
          </div>

          {/* Map Layer / API Provider Selector */}
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md p-2 rounded-xl border border-slate-200 shadow-md pointer-events-auto">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={activeTileKey}
              onChange={(e) => {
                if (e.target.value === 'mapbox' && !mapboxToken) {
                  setShowApiModal(true);
                }
                setActiveTileKey(e.target.value);
              }}
              className="py-1 px-2.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-800 font-body focus:outline-none font-medium"
            >
              <option value="osm">OpenStreetMap (Active)</option>
              <option value="carto_voyager">CartoDB Voyager</option>
              <option value="carto_light">CartoDB Positron</option>
              <option value="satellite">Esri Satellite</option>
              <option value="mapbox">Mapbox API (Custom Key)</option>
            </select>

            <button
              onClick={() => setShowApiModal(true)}
              title="Set Custom Map API Key"
              className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
            >
              <Key className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-200 text-[11px] shadow-sm flex items-center gap-3">
        <span className="font-heading font-bold text-slate-700">Triage:</span>
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A62626]"></span>
          <span>High</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-[#9A6216]"></span>
          <span>Medium</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2C6E49]"></span>
          <span>Low</span>
        </div>
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <span className="w-2.5 h-2.5 rounded-full bg-[#486581]"></span>
          <span>Provisional</span>
        </div>
      </div>

      {/* Leaflet DOM container */}
      <div
        ref={mapContainerRef}
        style={{ height, width: '100%' }}
        className="z-10 bg-slate-100"
      />

      {/* Modal for setting Custom Mapbox / Map API Key */}
      {showApiModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-slate-800" />
                <h4 className="font-heading font-bold text-sm text-slate-900">
                  Map API Configuration
                </h4>
              </div>
              <button
                onClick={() => setShowApiModal(false)}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              ResapWatch default layer uses <strong>OpenStreetMap</strong> and <strong>CartoDB</strong> (free, active without any token). If you have a custom <strong>Mapbox Access Token</strong>, paste it below to enable Mapbox vector/satellite tiles:
            </p>

            <form onSubmit={saveMapboxToken} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Mapbox Public Access Token (pk.ey...):
                </label>
                <input
                  type="text"
                  value={tempToken}
                  onChange={(e) => setTempToken(e.target.value)}
                  placeholder="pk.eyJ1IjoieW91ci11c2VybmFtZSI..."
                  className="w-full py-2 px-3 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApiModal(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white text-xs font-semibold hover:from-emerald-800 hover:to-teal-900 flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save & Apply Token</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
