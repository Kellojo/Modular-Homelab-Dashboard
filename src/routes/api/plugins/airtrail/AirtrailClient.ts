import { bearerAuth, fetchAllPages, PluginClient } from '#lib/server/plugin-client';

class AirtrailClient extends PluginClient {
	constructor() {
		super('airtrail', 'AirTrail', bearerAuth('AIRTRAIL_TOKEN'));
	}

	async getStats(): Promise<AirtrailStats> {
		return (await this.json<{ data: AirtrailStats }>('/api/v1/stats')).data;
	}

	getAllFlights(): Promise<AirtrailFlight[]> {
		return fetchAllPages(async (cursor) => {
			const page = await this.json<AirtrailFlightListResponse>('/api/v1/flights', {
				params: { limit: 100, cursor: cursor ?? undefined }
			});
			return { cursor: page.page?.nextCursor, results: page.data };
		});
	}
}

export const airtrail = new AirtrailClient();

export interface AirtrailStats {
	flights: number;
	distanceKm: number;
	durationSeconds: number;
	airports: number;
	topAirline: object | null;
	topAirport: object | null;
	topAircraft: object | null;
	topRoute: object | null;
}

interface AirtrailFlightListResponse {
	data: AirtrailFlight[];
	page: { nextCursor: string | null };
}

export interface AirtrailFlight {
	id: number;
	date: string;
	duration: number | null;
	from: AirtrailAirport | null;
	to: AirtrailAirport | null;
}

export interface AirtrailAirport {
	latitude: number | null;
	longitude: number | null;
}
