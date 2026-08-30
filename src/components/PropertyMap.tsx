import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { House } from '../lib/types';
import { formatPrice, neighborhoodFromAddress } from '../lib/format';

const ACCENT = '#bfa15f';

function pinIcon(booked: boolean) {
  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;width:34px;height:42px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35))">
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 0C7.6 0 0 7.6 0 17c0 12.2 15.3 23.6 16.2 24.3a1.7 1.7 0 0 0 1.6 0C18.7 40.6 34 29.2 34 17 34 7.6 26.4 0 17 0z" fill="${booked ? '#0f1115' : ACCENT}"/>
          <circle cx="17" cy="16" r="7" fill="white"/>
        </svg>
      </div>`,
    iconSize: [34, 42],
    iconAnchor: [17, 42],
    popupAnchor: [0, -40],
  });
}

function FitBounds({ houses }: { houses: House[] }) {
  const map = useMap();
  useEffect(() => {
    const points = houses
      .filter((h) => h.geo?.lat && h.geo?.lng)
      .map((h) => [h.geo!.lat, h.geo!.lng] as [number, number]);
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 12 });
  }, [houses, map]);
  return null;
}

interface Props {
  houses: House[];
  className?: string;
  fit?: boolean;
}

export default function PropertyMap({ houses, className = 'h-[420px]', fit = true }: Props) {
  const withGeo = houses.filter((h) => h.geo?.lat && h.geo?.lng);
  if (withGeo.length === 0) {
    return (
      <div className={`${className} w-full rounded-2xl border border-black/10 bg-brand-dark/5 flex items-center justify-center text-brand-dark/50 text-sm`}>
        Location map unavailable for this listing.
      </div>
    );
  }

  return (
    <MapContainer
      center={[withGeo[0].geo!.lat, withGeo[0].geo!.lng]}
      zoom={10}
      className={`${className} w-full rounded-2xl border border-black/10 z-0`}
      scrollWheelZoom={false}
      attributionControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {fit && withGeo.length > 1 ? <FitBounds houses={withGeo} /> : null}
      {withGeo.map((house) => (
        <Marker
          key={house.id}
          position={[house.geo!.lat, house.geo!.lng]}
          icon={pinIcon(house.status === 'booked')}
        >
          <Popup>
            <div className="w-52">
              <img
                src={house.images?.[0] || ''}
                alt={house.title}
                className="w-full h-28 object-cover rounded-lg mb-2"
              />
              <p className="text-[10px] uppercase tracking-widest text-brand-accent font-semibold">
                {neighborhoodFromAddress(house.address)}
              </p>
              <p className="font-serif font-semibold text-sm leading-tight text-brand-dark">{house.title}</p>
              <p className="text-sm font-medium text-brand-dark mt-1">{formatPrice(house.price)}</p>
              <Link
                to={`/residences/${house.id}`}
                className="inline-block mt-2 text-xs font-semibold text-brand-accent hover:underline"
              >
                View residence →
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
