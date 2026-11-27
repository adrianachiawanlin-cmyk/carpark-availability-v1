declare module 'shpjs' {
  import type { GeoJsonFeatureCollection } from '../data/singaporeGeoJsonFallback';

  export default function shp(
    buffer: ArrayBuffer | Uint8Array | Buffer
  ): Promise<GeoJsonFeatureCollection | GeoJsonFeatureCollection[]>;
}
