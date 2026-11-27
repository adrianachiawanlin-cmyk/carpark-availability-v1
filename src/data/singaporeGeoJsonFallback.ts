export interface GeoJsonGeometry {
  type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'MultiLineString' | 'Point' | 'MultiPoint';
  coordinates: unknown;
}

export interface GeoJsonFeature {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry: GeoJsonGeometry;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export type LtaGeospatialLayerId =
  | 'ParkingStandardsZone'
  | 'RoadSectionLine'
  | 'ERPGantry'
  | 'BusStopLocation'
  | 'CyclingPath'
  | 'CoveredLinkWay'
  | 'TrainStationExit';

export const ALLOWED_LTA_LAYER_IDS: readonly LtaGeospatialLayerId[] = [
  'ParkingStandardsZone',
  'RoadSectionLine',
  'ERPGantry',
  'BusStopLocation',
  'CyclingPath',
  'CoveredLinkWay',
  'TrainStationExit',
] as const;

/**
 * Preview GeoJSON geometry representing Singapore whole island boundaries,
 * LTA Parking Standards Zones, and arterial expressway corridors (WGS84 [lng, lat]).
 * Replaced automatically by live ESRI Shapefile GeoJSON from LTA GeospatialWholeIsland
 * once LTA_ACCOUNT_KEY is set on the server.
 */
export const FALLBACK_SINGAPORE_GEOJSON: GeoJsonFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    // Singapore Main Island shoreline polygon
    {
      type: 'Feature',
      properties: { kind: 'island', name: 'Singapore Main Island' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.635, 1.325],
            [103.652, 1.352],
            [103.678, 1.375],
            [103.698, 1.402],
            [103.725, 1.425],
            [103.758, 1.443],
            [103.792, 1.454],
            [103.828, 1.462],
            [103.864, 1.448],
            [103.896, 1.422],
            [103.928, 1.406],
            [103.962, 1.394],
            [103.998, 1.384],
            [104.018, 1.362],
            [104.006, 1.334],
            [103.972, 1.312],
            [103.932, 1.298],
            [103.894, 1.289],
            [103.868, 1.276],
            [103.848, 1.268],
            [103.822, 1.262],
            [103.792, 1.272],
            [103.760, 1.292],
            [103.724, 1.304],
            [103.685, 1.312],
            [103.652, 1.316],
            [103.635, 1.325],
          ],
        ],
      },
    },
    // Sentosa Island
    {
      type: 'Feature',
      properties: { kind: 'island', name: 'Sentosa' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.811, 1.254],
            [103.831, 1.258],
            [103.844, 1.249],
            [103.833, 1.240],
            [103.816, 1.243],
            [103.811, 1.254],
          ],
        ],
      },
    },
    // Jurong Island
    {
      type: 'Feature',
      properties: { kind: 'island', name: 'Jurong Island' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.678, 1.278],
            [103.718, 1.280],
            [103.741, 1.264],
            [103.725, 1.246],
            [103.688, 1.252],
            [103.672, 1.268],
            [103.678, 1.278],
          ],
        ],
      },
    },
    // Pulau Ubin
    {
      type: 'Feature',
      properties: { kind: 'island', name: 'Pulau Ubin' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.938, 1.414],
            [103.978, 1.421],
            [103.994, 1.406],
            [103.968, 1.396],
            [103.938, 1.404],
            [103.938, 1.414],
          ],
        ],
      },
    },
    // LTA Parking Standards Zone 1 (Central / CBD / Orchard)
    {
      type: 'Feature',
      properties: { kind: 'zone', ZONE: 'Zone 1 (Central)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.820, 1.312],
            [103.864, 1.312],
            [103.868, 1.274],
            [103.836, 1.270],
            [103.820, 1.286],
            [103.820, 1.312],
          ],
        ],
      },
    },
    // LTA Parking Standards Zone 2 (Regional Centres: Jurong East / Tampines / Woodlands)
    {
      type: 'Feature',
      properties: { kind: 'zone', ZONE: 'Zone 2 (Jurong East)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.732, 1.344],
            [103.756, 1.344],
            [103.756, 1.324],
            [103.732, 1.324],
            [103.732, 1.344],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { kind: 'zone', ZONE: 'Zone 2 (Tampines)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.934, 1.364],
            [103.958, 1.364],
            [103.958, 1.344],
            [103.934, 1.344],
            [103.934, 1.364],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { kind: 'zone', ZONE: 'Zone 2 (Woodlands)' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [103.776, 1.446],
            [103.800, 1.446],
            [103.800, 1.428],
            [103.776, 1.428],
            [103.776, 1.446],
          ],
        ],
      },
    },
    // Major Expressways (PIE / AYE / CTE / ECP / SLE)
    {
      type: 'Feature',
      properties: { kind: 'road', name: 'PIE' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [103.688, 1.348],
          [103.745, 1.345],
          [103.805, 1.334],
          [103.856, 1.326],
          [103.908, 1.329],
          [103.958, 1.342],
          [103.988, 1.356],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { kind: 'road', name: 'CTE / SLE' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [103.838, 1.288],
          [103.846, 1.318],
          [103.854, 1.348],
          [103.848, 1.384],
          [103.816, 1.418],
          [103.782, 1.434],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { kind: 'road', name: 'AYE / ECP' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [103.702, 1.326],
          [103.758, 1.304],
          [103.815, 1.278],
          [103.862, 1.288],
          [103.912, 1.304],
          [103.968, 1.328],
        ],
      },
    },
  ],
};
