import { formatDate, formatInteger, pluralize } from '#lib/format';
import { createHistoryEndpoint } from '#lib/server/endpoints';
import { ValueState, type FillDataWidgetValue } from '#lib/types';
import { groupByDay, sinceFromUrl } from '#lib/server/dates';
import { n8n, type N8nExecution, type N8nExecutionStatus } from '../N8nClient';

const STATUS_LABELS: [N8nExecutionStatus, string][] = [
	['success', 'Successful'],
	['error', 'Errors'],
	['canceled', 'Canceled'],
	['waiting', 'Waiting'],
	['running', 'Running']
];

export const GET = createHistoryEndpoint(async (requestUrl) => {
	const { since, days } = sinceFromUrl(requestUrl);
	const [executions, url] = await Promise.all([n8n.getExecutionsSince(since), n8n.getBaseUrl()]);

	return {
		current: {
			...widgetValue(executions, `Executions in the last ${pluralize(days, 'day')}`),
			url: url ?? undefined
		},
		history: groupByDay(executions, (execution) => execution.startedAt).map(
			([day, dayExecutions]) => ({
				timestamp: new Date(day),
				value: widgetValue(dayExecutions, `Executions on ${formatDate(day)}`)
			})
		)
	};
});

function widgetValue(executions: N8nExecution[], label: string): FillDataWidgetValue {
	const total = executions.length;
	const counts = new Map<N8nExecutionStatus, number>();
	for (const { status } of executions) counts.set(status, (counts.get(status) ?? 0) + 1);
	const errors = counts.get('error') ?? 0;

	let classification = ValueState.Success;
	if (errors > 0) classification = errors / total > 0.5 ? ValueState.Error : ValueState.Warning;

	const tooltip = [`${label}:`, `Overall: ${formatInteger(total)}`];
	for (const [status, statusLabel] of STATUS_LABELS) {
		const count = counts.get(status) ?? 0;
		if (count > 0) tooltip.push(`${statusLabel}: ${formatInteger(count)}`);
	}

	return {
		displayValue: `${formatInteger(total)} executions${errors > 0 ? `, ${formatInteger(errors)} errors` : ''}`,
		value: total,
		classification,
		unit: '',
		tooltip: tooltip.join('\n')
	};
}
