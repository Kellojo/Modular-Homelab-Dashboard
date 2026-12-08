import { bearerAuth, PluginClient } from '#lib/server/plugin-client';
import { requireSecret } from '#lib/server/secrets';

const TOKEN_ENV = 'HOME_ASSISTANT_TOKEN';
const WEBSOCKET_TIMEOUT_MS = 10_000;

class HomeAssistantClient extends PluginClient {
	constructor() {
		super('homeassistant', 'Home Assistant', bearerAuth(TOKEN_ENV));
	}

	getState(entityId: string): Promise<HomeAssistantState> {
		return this.json<HomeAssistantState>(`/api/states/${encodeURIComponent(entityId)}`);
	}

	getAllStates(): Promise<HomeAssistantState[]> {
		return this.json<HomeAssistantState[]>('/api/states');
	}

	getAllDevices(): Promise<HomeAssistantDevice[]> {
		return this.websocketCommand<HomeAssistantDevice[]>('config/device_registry/list');
	}

	async renderTemplate(template: string): Promise<string> {
		const response = await this.fetch('/api/template', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ template })
		});
		return response.text();
	}

	/** Name of the entity's area, or null when it has none. */
	async getAreaOfEntity(entityId: string): Promise<string | null> {
		const area = (await this.renderTemplate(`{{ area_name(${JSON.stringify(entityId)}) }}`)).trim();
		return area && area !== 'None' ? area : null;
	}

	/** Runs a single command over the WebSocket API (some data, like devices, isn't in REST). */
	async websocketCommand<T>(type: string): Promise<T> {
		const token = requireSecret(TOKEN_ENV);
		const url = await this.url('/api/websocket');
		url.protocol = url.protocol.replace(/^http/, 'ws');

		return new Promise<T>((resolve, reject) => {
			const ws = new WebSocket(url);
			const finish = (error: Error | null, result?: T) => {
				clearTimeout(timeout);
				ws.close();
				if (error) reject(error);
				else resolve(result as T);
			};
			const timeout = setTimeout(
				() => finish(new Error(`Home Assistant WebSocket command ${type} timed out`)),
				WEBSOCKET_TIMEOUT_MS
			);

			ws.onmessage = (event) => {
				let message: HomeAssistantWebSocketMessage<T>;
				try {
					message = JSON.parse(String(event.data));
				} catch (e) {
					return finish(new Error(`Invalid Home Assistant WebSocket message: ${e}`));
				}

				if (message.type === 'auth_required') {
					ws.send(JSON.stringify({ type: 'auth', access_token: token }));
				} else if (message.type === 'auth_ok') {
					ws.send(JSON.stringify({ id: 1, type }));
				} else if (message.type === 'auth_invalid') {
					finish(new Error(`Home Assistant authentication failed, check ${TOKEN_ENV}`));
				} else if (message.type === 'result' && message.id === 1) {
					if (message.success) finish(null, message.result);
					else finish(new Error(`Home Assistant command ${type} failed`));
				}
			};
			ws.onerror = () => finish(new Error(`Home Assistant WebSocket connection to ${url} failed`));
			ws.onclose = (event) => {
				if (event.code !== 1000) {
					finish(new Error(`Home Assistant WebSocket closed unexpectedly (${event.code})`));
				}
			};
		});
	}
}

export const homeAssistant = new HomeAssistantClient();

export interface HomeAssistantState {
	entity_id: string;
	state: string;
	attributes: Record<string, unknown> & {
		friendly_name?: string;
		unit_of_measurement?: string;
		device_class?: string;
	};
	last_changed: string;
	last_updated: string;
	context: { id: string; user_id: string | null };
}

interface HomeAssistantWebSocketMessage<T> {
	id?: number;
	type: string;
	success?: boolean;
	result?: T;
}

export interface HomeAssistantDevice {
	area_id: string | null;
	id: string;
	labels: string[];
	manufacturer: string;
	model: string;
	model_id: string | null;
	name_by_user: string;
	name: string;
	primary_config_entry: string;
	modified_at: number;
	created_at: number;
}
