import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, Layers, MapPin, Navigation } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { PublicSectorOverview } from '../types.ts';

interface PopayanMapProps {
  sectors: PublicSectorOverview[];
  selectedSectorId: number | null;
  onSelectSector: (sectorId: number) => void;
  userCoords: { lat: number; lng: number } | null;
}

const POPAYAN_CENTER: [number, number] = [2.4448, -76.6147];

export function PopayanMap({
  sectors,
  selectedSectorId,
  onSelectSector,
  userCoords,
}: PopayanMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const sectorsWithGeometry = useMemo(
    () => sectors.filter((s) => s.geometry !== null),
    [sectors]
  );

  const incompleteCoverageCount = useMemo(
    () =>
      sectors.filter(
        (s) => s.coverageStatus !== 'completa' || s.geometry === null
      ).length,
    [sectors]
  );

  const hasDemoSectors = useMemo(
    () => sectors.some((s) => s.isDemo),
    [sectors]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = L.map(containerRef.current, {
        center: POPAYAN_CENTER,
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      return () => {
        map.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      };
    } catch (err) {
      console.warn('No se pudo inicializar el mapa Leaflet:', err);
      return undefined;
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    sectorsWithGeometry.forEach((sector) => {
      const geom = sector.geometry!;
      const isSelected = sector.id === selectedSectorId;
      const hasVerified = sector.verifiedScheduleCount > 0;

      const baseColor = isSelected
        ? '#32363F'
        : hasVerified
          ? '#2D8A44'
          : '#E9A655';

      const fillColor = isSelected
        ? '#E9A655'
        : hasVerified
          ? '#66B853'
          : '#E9A655';

      const fillOpacity = isSelected ? 0.85 : 0.65;

      const safePopup = document.createElement('div');
      safePopup.className = 'text-xs text-[#22262D] space-y-1 max-w-[240px]';

      const titleEl = document.createElement('div');
      titleEl.className = 'font-semibold text-sm text-[#1F6B36]';
      titleEl.textContent = sector.name;
      safePopup.appendChild(titleEl);

      const metaEl = document.createElement('div');
      metaEl.className = 'text-[#465260]';
      metaEl.textContent = hasVerified
        ? `${sector.verifiedScheduleCount} horario(s) publicado(s)${sector.isDemo ? ' · DEMO / NO OFICIAL' : ''}`
        : 'Sin horario confirmado para publicación';
      safePopup.appendChild(metaEl);

      const noteEl = document.createElement('div');
      noteEl.className = 'text-[11px] text-[#5B6877] pt-1 border-t border-[#DDEADF]';
      noteEl.textContent = geom.sourceNote;
      safePopup.appendChild(noteEl);

      if (geom.geometryType === 'Polygon' && geom.geojson.type === 'Polygon') {
        const layer = L.geoJSON(
          {
            type: 'Feature',
            properties: { id: sector.id },
            geometry: geom.geojson,
          } as GeoJSON.Feature,
          {
            style: {
              color: baseColor,
              weight: isSelected ? 3 : 2,
              fillColor,
              fillOpacity: isSelected ? 0.34 : 0.22,
              dashArray: sector.isDemo ? '5 4' : undefined,
            },
          }
        );

        layer.bindPopup(safePopup);
        layer.on('click', () => {
          onSelectSector(sector.id);
        });
        layer.addTo(group);

        if (isSelected) {
          const bounds = layer.getBounds();
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
          }
        }
      } else {
        const marker = L.circleMarker([geom.centroidLat, geom.centroidLng], {
          radius: isSelected ? 12 : 9,
          color: baseColor,
          weight: isSelected ? 3 : 2,
          fillColor,
          fillOpacity,
        });
        marker.bindPopup(safePopup);
        marker.on('click', () => {
          onSelectSector(sector.id);
        });
        marker.addTo(group);

        if (isSelected) {
          map.setView([geom.centroidLat, geom.centroidLng], 15);
        }
      }
    });

    if (userCoords) {
      const userMarker = L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 8,
        color: '#32363F',
        weight: 2,
        fillColor: '#659980',
        fillOpacity: 0.95,
      });
      const userTip = document.createElement('div');
      userTip.className = 'text-xs font-medium text-[#22262D]';
      userTip.textContent = 'Tu ubicación aproximada (solo sesión actual)';
      userMarker.bindPopup(userTip);
      userMarker.addTo(group);
    }
  }, [sectorsWithGeometry, selectedSectorId, onSelectSector, userCoords]);

  const handleRecenter = () => {
    mapRef.current?.setView(POPAYAN_CENTER, 13);
  };

  return (
    <div className="bg-white dark:bg-[#222730] border border-[#CFE0D4] dark:border-[#343C48] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#DCE9DF] dark:border-[#343C48] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#22262D] dark:text-[#EEF2EF] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1F6B36] dark:text-[#66B853]" />
            Mapa georreferenciado de Popayán
          </h3>
          <p className="text-xs text-[#525E6B] dark:text-[#8F9CB1] mt-0.5">
            Área urbana de Popayán (2.4448, -76.6147) · Cartografía base OpenStreetMap
          </p>
        </div>
        <button
          type="button"
          onClick={handleRecenter}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F6B36] dark:text-[#85D476] bg-[#EBF4EE] dark:bg-[#2B313C] hover:bg-[#DCEADF] dark:hover:bg-[#353C4A] border border-[#CFE0D4] dark:border-[#3A4352] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5" />
          Centrar en Popayán
        </button>
      </div>

      {incompleteCoverageCount > 0 && (
        <div className="px-5 py-2.5 bg-[#FEF7E6] dark:bg-[#2F271A] border-b border-[#F2D28B] dark:border-[#634B24] text-xs text-[#7C4D0B] dark:text-[#F4C87A] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C97B18] dark:text-[#E9A655]" />
          <span>
            <strong>Puntos de referencia por comuna:</strong> {incompleteCoverageCount}{' '}
            sector(es) usan marcadores de ubicación referencial conforme al PPSA 2022, sin dibujar límites catastrales no verificados.
          </span>
        </div>
      )}

      <div className="relative">
        <div
          ref={containerRef}
          className="w-full h-[380px] sm:h-[440px] bg-[#EBF4EE] dark:bg-[#1B2028]"
          aria-label="Mapa interactivo de recolección en Popayán"
        />



      {sectors.length > 0 && <>
      {/* Leyenda cartográfica */}
      <div className="px-5 py-3 bg-[#F7FAF7] dark:bg-[#1E232B] border-t border-[#DCE9DF] dark:border-[#343C48] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#465260] dark:text-[#B8C2D0]">
        <span className="font-medium text-[#22262D] dark:text-[#EEF2EF]">
          Leyenda cartográfica:
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#66B853] border-2 border-[#2D8A44] inline-block" />
          Sector con horario oficial publicado
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#E9A655] border-2 border-[#32363F] dark:border-white inline-block" />
          Sector seleccionado
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#E9A655] inline-block" />
          Pendiente de confirmación de microruta
        </span>
        {hasDemoSectors && (
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm border-2 border-dashed border-[#525E6B] inline-block" />
            Trazo discontinuo: registro marcado como DEMO
          </span>
        )}
      </div>
      </>}
    </div>
    </div>
  );
}
