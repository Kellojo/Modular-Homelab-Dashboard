// Types shared by the server (plugins) and the client (widgets). Keep this module free of
// server-only imports.

export enum ValueState {
	Success = 'success',
	Warning = 'warning',
	Error = 'error',
	Info = 'info',
	Unknown = 'unknown'
}

interface Thresholds {
	warning: number;
	error: number;
}

/** Classifies a value where lower is better (e.g. CPU load, temperature). */
export function getValueStateLIB(value: number, { warning, error }: Thresholds): ValueState {
	if (value >= error) return ValueState.Error;
	if (value >= warning) return ValueState.Warning;
	if (value >= 0) return ValueState.Success;
	return ValueState.Unknown;
}

/** Classifies a value where higher is better (e.g. uptime). */
export function getValueStateHIB(value: number, { warning, error }: Thresholds): ValueState {
	if (value <= error) return ValueState.Error;
	if (value <= warning) return ValueState.Warning;
	return ValueState.Success;
}

export interface GradientColor {
	color: string;
	/** Position in percent, 0-100. */
	stop: number;
}

export interface Gradient {
	colors: GradientColor[];
	horizontal: boolean;
}

export const TemperatureGradient: Gradient = {
	colors: [
		{ color: 'var(--color-error)', stop: 0 },
		{ color: 'var(--color-warning)', stop: 50 },
		{ color: 'var(--color-info)', stop: 100 }
	],
	horizontal: false
};

export const CpuLoadGradient: Gradient = {
	colors: [
		{ color: 'var(--color-error)', stop: 0 },
		{ color: 'var(--color-warning)', stop: 50 },
		{ color: 'var(--color-success)', stop: 100 }
	],
	horizontal: false
};

export interface TextDataWidgetValue {
	displayValue: string;
	classification: ValueState;
	url?: string;
}

export interface FillDataWidgetValue {
	displayValue: string;
	value: number | string;
	classification: ValueState;
	tooltip: string;
	url?: string;
	unit: string;
	min?: number;
	max?: number;
	gradient?: Gradient;
}

export interface ListDataWidgetValue {
	displayValue: string;
	items: FillDataWidgetValue[];
	/** Shown in an empty list's free space, e.g. "Containers you start will show up here". */
	emptyHint?: string;
	url?: string;
}

export type WidgetValue = TextDataWidgetValue | FillDataWidgetValue | ListDataWidgetValue;

export interface DataWidgetResponseHistoryPoint<T = FillDataWidgetValue> {
	timestamp: Date | string;
	value: T;
}

export interface DataWidgetResponse<T = FillDataWidgetValue> {
	current: T;
	history: DataWidgetResponseHistoryPoint<T>[];
}

/* ---------------------------------------------------------------- dashboard.yaml */

export type DataWidgetSubtype =
	'text' | 'fill' | 'progressbar' | 'line' | 'bar' | 'statushistory' | 'heatmap' | 'list';

export interface WidgetConfig {
	type: 'title' | 'link' | 'text' | 'datawidget';
	subtype?: DataWidgetSubtype;
	title?: string;
	subtitle?: string;
	url?: string;
	icon?: string;
	iconify?: string;
	iconRounded?: boolean;
	width?: number;
	height?: number;
	datasource?: string;
	datapoint?: string;
	datafilters?: Record<string, string | number | boolean>;
	refreshInterval?: number;
	minValue?: number;
	maxValue?: number;
}

export interface DashboardSettings {
	historyLength: number;
	refreshCron: string;
	disableSeasonalEvents: boolean;
	disableSessionExpirationCheck: boolean;
	showClock: boolean;
	background?: {
		url?: string;
		blur?: string;
		brightness?: string | number;
	};
}

export interface PluginConfig {
	url?: string;
	[key: string]: unknown;
}

export interface DashboardConfig {
	config: DashboardSettings;
	plugins: Record<string, PluginConfig>;
	widgets: WidgetConfig[];
}

/** API path of a widget's data endpoint, e.g. `system` + `cpu.load` -> `/api/plugins/system/cpu/load`. */
export function getWidgetDataUrl(
	datasource: string,
	datapoint: string,
	datafilters?: Record<string, string | number | boolean>
): string {
	const path = `/api/plugins/${datasource}/${datapoint.replaceAll('.', '/')}`;
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(datafilters ?? {})) params.set(key, String(value));
	const query = params.toString();
	return query ? `${path}?${query}` : path;
}
