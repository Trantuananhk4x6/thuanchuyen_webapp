const GOONG_BASE = "https://rsapi.goong.io";
const API_KEY = () => process.env.GOONG_API_KEY!;

export interface GoongRoute {
  distanceKm: number;
  durationMin: number;
  polylineEncoded: string;
}

export interface GoongDistanceCell {
  distanceM: number;
  durationS: number;
}

export async function getDirections(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
): Promise<GoongRoute> {
  const url = new URL(`${GOONG_BASE}/Direction`);
  url.searchParams.set("origin", `${originLat},${originLng}`);
  url.searchParams.set("destination", `${destLat},${destLng}`);
  url.searchParams.set("vehicle", "car");
  url.searchParams.set("api_key", API_KEY());

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Goong Directions error: ${res.status}`);

  const json = await res.json();
  const leg = json.routes[0].legs[0];
  return {
    distanceKm: leg.distance.value / 1000,
    durationMin: Math.ceil(leg.duration.value / 60),
    polylineEncoded: json.routes[0].overview_polyline.points,
  };
}

export async function getDistanceMatrix(
  origins: Array<{ lat: number; lng: number }>,
  destinations: Array<{ lat: number; lng: number }>,
): Promise<GoongDistanceCell[][]> {
  const originStr = origins.map((p) => `${p.lat},${p.lng}`).join("|");
  const destStr = destinations.map((p) => `${p.lat},${p.lng}`).join("|");

  const url = new URL(`${GOONG_BASE}/DistanceMatrix`);
  url.searchParams.set("origins", originStr);
  url.searchParams.set("destinations", destStr);
  url.searchParams.set("vehicle", "car");
  url.searchParams.set("api_key", API_KEY());

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Goong DistanceMatrix error: ${res.status}`);

  const json = await res.json();
  return json.rows.map((row: { elements: Array<{ distance: { value: number }; duration: { value: number } }> }) =>
    row.elements.map((el: { distance: { value: number }; duration: { value: number } }) => ({
      distanceM: el.distance.value,
      durationS: el.duration.value,
    })),
  );
}
