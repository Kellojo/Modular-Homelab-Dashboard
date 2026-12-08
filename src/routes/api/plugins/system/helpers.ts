import * as si from 'systeminformation';
import { formatFileSize } from '#lib/format';
import {
	getValueStateLIB,
	ValueState,
	type FillDataWidgetValue,
	type TextDataWidgetValue
} from '#lib/types';

/** A usage bar for `used` of `total` bytes, e.g. "3.2 GB / 16 GB". */
export function usageValue(used: number, total: number): FillDataWidgetValue {
	const percent = total > 0 ? (used / total) * 100 : 0;
	const displayValue = `${formatFileSize(used, 1)} / ${formatFileSize(total, 1)}`;
	return {
		displayValue,
		value: percent,
		classification:
			total > 0 ? getValueStateLIB(percent, { warning: 70, error: 90 }) : ValueState.Unknown,
		unit: '%',
		min: 0,
		max: 100,
		tooltip: `${displayValue} (${percent.toFixed(1)}%)`
	};
}

/** Sums a counter over all network interfaces and formats it as bytes. */
export async function networkTotal(
	field: 'rx_bytes' | 'tx_bytes' | 'tx_sec',
	suffix = ''
): Promise<TextDataWidgetValue> {
	const stats = await si.networkStats('*');
	const total = stats.reduce((sum, iface) => sum + (iface[field] ?? 0), 0);
	return {
		displayValue: `${formatFileSize(total, 1)}${suffix}`,
		classification: ValueState.Success
	};
}
