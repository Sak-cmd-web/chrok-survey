'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CAMBODIA_BOUNDS } from '@plov-chrok/shared';
import type { FloodReportDto, VerificationStatus } from '@plov-chrok/shared';

interface AdminReportsMapProps {
  reports: FloodReportDto[];
  showDryRoads: boolean;
  onSelectReport: (report: FloodReportDto) => void;
}

function getStatusColor(status: VerificationStatus): string {
  if (status === 'Verified') return '#dc2626';
  if (status === 'Rejected') return '#64748b';
  return '#d97706';
}

function createPopupElement(
  report: FloodReportDto,
  kind: 'flood' | 'other' | 'dry',
  onSelectReport: (report: FloodReportDto) => void,
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'text-xs space-y-1 min-w-[200px]';

  const title = document.createElement('div');
  title.className = 'font-semibold text-slate-900';
  title.textContent =
    kind === 'flood'
      ? `Flooded Road (${report.verificationStatus})`
      : kind === 'other'
        ? `Other Flooded Road - Q10 (${report.verificationStatus})`
        : `Dry Alternative Road (${report.verificationStatus})`;
  container.appendChild(title);

  const area = document.createElement('div');
  area.className = 'text-slate-600';
  area.textContent = `${report.administrativeArea.commune}, ${report.administrativeArea.district}, ${report.administrativeArea.province}`;
  container.appendChild(area);

  const roadName =
    kind === 'flood'
      ? report.floodLocation?.roadName
      : kind === 'other'
        ? report.otherFloodLocation?.roadName
        : report.dryRoadLocation?.roadName;
  if (roadName) {
    const roadEl = document.createElement('div');
    roadEl.className = 'text-slate-800 font-medium';
    roadEl.textContent = `Road: ${roadName}`;
    container.appendChild(roadEl);
  }

  if (kind === 'flood' && report.floodLocation?.floodFrequency) {
    const freqEl = document.createElement('div');
    freqEl.className = 'text-slate-700';
    freqEl.textContent = `Floods: ${report.floodLocation.floodFrequency}`;
    container.appendChild(freqEl);
  }
  if (kind === 'other' && report.otherFloodLocation?.floodFrequency) {
    const freqEl = document.createElement('div');
    freqEl.className = 'text-slate-700';
    freqEl.textContent = `Floods: ${report.otherFloodLocation.floodFrequency}`;
    container.appendChild(freqEl);
  }
  if (kind === 'flood' && report.floodDepth) {
    const depthEl = document.createElement('div');
    depthEl.className = 'text-slate-700';
    depthEl.textContent = `Depth: ${report.floodDepth}`;
    container.appendChild(depthEl);
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className =
    'mt-1.5 inline-block rounded bg-slate-900 text-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-700';
  btn.textContent = 'Review / Edit Report';
  btn.addEventListener('click', () => onSelectReport(report));
  container.appendChild(btn);

  return container;
}

export default function AdminReportsMap({
  reports,
  showDryRoads,
  onSelectReport,
}: AdminReportsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectReport);
  onSelectRef.current = onSelectReport;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [CAMBODIA_BOUNDS.centerLat, CAMBODIA_BOUNDS.centerLng],
      zoom: CAMBODIA_BOUNDS.defaultZoom,
      minZoom: 6,
      maxZoom: 19,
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
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    for (const report of reports) {
      if (report.floodLocation) {
        const { latitude, longitude } = report.floodLocation;
        const color = getStatusColor(report.verificationStatus);
        const marker = L.circleMarker([latitude, longitude], {
          radius: 8,
          fillColor: color,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        });
        marker.bindPopup(() =>
          createPopupElement(report, 'flood', onSelectRef.current),
        );
        marker.addTo(group);
        boundsPoints.push([latitude, longitude]);
      }

      if (report.otherFloodLocation) {
        const { latitude, longitude } = report.otherFloodLocation;
        const marker = L.circleMarker([latitude, longitude], {
          radius: 7,
          fillColor: '#7c3aed',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        });
        marker.bindPopup(() =>
          createPopupElement(report, 'other', onSelectRef.current),
        );
        marker.addTo(group);
        boundsPoints.push([latitude, longitude]);
      }

      if (showDryRoads && report.dryRoadLocation) {
        const { latitude, longitude } = report.dryRoadLocation;
        const marker = L.circleMarker([latitude, longitude], {
          radius: 7,
          fillColor: '#059669',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        });
        marker.bindPopup(() =>
          createPopupElement(report, 'dry', onSelectRef.current),
        );
        marker.addTo(group);
        boundsPoints.push([latitude, longitude]);
      }
    }

    if (boundsPoints.length > 0) {
      const bounds = L.latLngBounds(boundsPoints);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [reports, showDryRoads]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" />
          Pending flood pin
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-600 inline-block" />
          Verified flood pin
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-500 inline-block" />
          Rejected flood pin
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-violet-600 inline-block" />
          Other flooded road (Q10)
        </span>
        {showDryRoads && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" />
            Dry alternative road
          </span>
        )}
      </div>
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={containerRef} className="w-full h-[420px]" />
      </div>
    </div>
  );
}
