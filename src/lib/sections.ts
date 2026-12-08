import type { WidgetConfig } from './types';

export interface Section {
	title?: string;
	widgets: WidgetConfig[];
}

/** Splits the widget list into sections, each started by a `title` widget. */
export function groupIntoSections(widgets: WidgetConfig[]): Section[] {
	const sections: Section[] = [];
	for (const widget of widgets) {
		if (widget.type === 'title') {
			sections.push({ title: widget.title, widgets: [] });
			continue;
		}
		if (sections.length === 0) sections.push({ widgets: [] });
		sections.at(-1)!.widgets.push(widget);
	}
	return sections;
}
