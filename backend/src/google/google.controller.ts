import { Controller, Get, Query } from '@nestjs/common';
import { GoogleService } from './google.service';

@Controller('google')
export class GoogleController {
  constructor(private readonly googleService: GoogleService) {}

  @Get('place-details')
  async placeDetails(@Query('placeId') placeId: string) {
    return this.googleService.getPlaceDetails(placeId);
  }
}
