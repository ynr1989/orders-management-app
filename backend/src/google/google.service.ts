import { Injectable } from '@nestjs/common';

@Injectable()
export class GoogleService {
  private readonly apiKey = process.env.GOOGLE_MAPS_API_KEY;

  async getPlaceDetails(placeId: string) {
    if (!this.apiKey) {
      throw new Error('GOOGLE_MAPS_API_KEY not set');
    }
    const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
    url.searchParams.set('place_id', placeId);
    url.searchParams.set('key', this.apiKey);
    url.searchParams.set('fields', 'formatted_address,geometry');

    const res = await fetch(url.toString());
    const json = await res.json();

    if (json.status !== 'OK') {
      throw new Error(`Google Places error: ${json.status}`);
    }

    const result = json.result;
    return {
      placeId,
      formattedAddress: result.formatted_address,
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng
    };
  }
}
