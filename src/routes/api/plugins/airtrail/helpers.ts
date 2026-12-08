import { formatInteger } from '#lib/format';
import type { AirtrailFlight } from './AirtrailClient';

export interface YearBreakdown {
	thisYear: number;
	overall: number;
}

/** Sums `valueOf` (default: 1 per flight) over this year's flights and over all flights. */
export function sumByYear(
	flights: AirtrailFlight[],
	valueOf: (flight: AirtrailFlight) => number = () => 1
): YearBreakdown {
	const year = new Date().getFullYear();
	let thisYear = 0;
	let overall = 0;
	for (const flight of flights) {
		const value = valueOf(flight);
		overall += value;
		if (new Date(flight.date).getFullYear() === year) thisYear += value;
	}
	return { thisYear, overall };
}

/** AirTrail only reports the total distance, so this year's share is estimated per flight. */
export function estimateDistanceThisYear(flights: YearBreakdown, overallKm: number): YearBreakdown {
	const perFlight = flights.overall === 0 ? 0 : overallKm / flights.overall;
	return { thisYear: Math.round(perFlight * flights.thisYear), overall: overallKm };
}

export function formatDuration(seconds: number): string {
	const totalMinutes = Math.round(seconds / 60);
	const days = Math.floor(totalMinutes / (60 * 24));
	const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
	const minutes = totalMinutes % 60;

	if (days > 0) return `${days}d ${hours}h`;
	if (hours > 0) return `${hours}h ${minutes}m`;
	return `${minutes}m`;
}

/** "12 km (340 all time)", or just "340 km" when everything happened this year. */
export function formatCombined(
	{ thisYear, overall }: YearBreakdown,
	unit = '',
	format: (value: number) => string = formatInteger
): string {
	const suffix = unit ? ` ${unit}` : '';
	if (thisYear === overall) return `${format(overall)}${suffix}`;
	return `${format(thisYear)}${suffix} (${format(overall)} all time)`;
}

export function yearPlusAllTooltip(
	label: string,
	{ thisYear, overall }: YearBreakdown,
	format: (value: number) => string
): string {
	return `${label} this year: ${format(thisYear)}\n${label} all time: ${format(overall)}`;
}

export function flightUnit({ thisYear }: YearBreakdown): string {
	return thisYear === 1 ? 'flight' : 'flights';
}
