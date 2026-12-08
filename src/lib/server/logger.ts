// Minimal scoped console logger: `2026-12-08 19:56:53 [CRON] ✔ message`.

type Level = 'info' | 'success' | 'warn' | 'error' | 'debug';

const STYLE: Record<Level, { symbol: string; color: number; write: (msg: string) => void }> = {
	info: { symbol: 'ℹ', color: 34, write: console.log },
	success: { symbol: '✔', color: 32, write: console.log },
	warn: { symbol: '⚠', color: 33, write: console.warn },
	error: { symbol: '✖', color: 31, write: console.error },
	debug: { symbol: '•', color: 90, write: console.debug }
};

const useColor = process.stdout?.isTTY && !process.env.NO_COLOR;
const paint = (color: number, text: string) => (useColor ? `\x1b[${color}m${text}\x1b[0m` : text);

function log(level: Level, scope: string, message: string) {
	const { symbol, color, write } = STYLE[level];
	const time = new Date().toISOString().replace('T', ' ').slice(0, 19);
	write(`${paint(90, time)} ${paint(90, `[${scope}]`)} ${paint(color, symbol)} ${message}`);
}

export const logger = {
	info: (scope: string, message: string) => log('info', scope, message),
	success: (scope: string, message: string) => log('success', scope, message),
	warn: (scope: string, message: string) => log('warn', scope, message),
	error: (scope: string, message: string) => log('error', scope, message),
	debug: (scope: string, message: string) => log('debug', scope, message)
};

export function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
