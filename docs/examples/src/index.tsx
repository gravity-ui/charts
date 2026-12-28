import React from 'react';

import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';

import {ChartPlayground} from './ChartPlayground';
import {DocsTheme} from './DocsTheme';
import {ExamplesGallery} from './ExamplesGallery';
import {registry} from './charts/registry';
import {OverviewDashboardExample} from './overview/dashboard';

import '@gravity-ui/uikit/styles/fonts.scss';
import '@gravity-ui/uikit/styles/styles.scss';

const MOUNTED_ATTR = 'data-chart-mounted';

// Track roots so we can unmount them when Diplodoc removes their elements
// (e.g. on theme switch), avoiding React root leaks.
const mountedRoots = new Map<HTMLElement, Root>();

function mount(el: HTMLElement, element: React.ReactNode) {
    if (el.getAttribute(MOUNTED_ATTR)) return;
    el.setAttribute(MOUNTED_ATTR, 'true');
    const root = createRoot(el);
    mountedRoots.set(el, root);
    root.render(element);
}

function mountExamples() {
    document.querySelectorAll<HTMLElement>('[data-chart-dashboard]').forEach((el) => {
        mount(
            el,
            <DocsTheme>
                <OverviewDashboardExample />
            </DocsTheme>,
        );
    });
    document.querySelectorAll<HTMLElement>('[data-chart-examples]').forEach((el) => {
        mount(
            el,
            <DocsTheme>
                <ExamplesGallery />
            </DocsTheme>,
        );
    });
    document.querySelectorAll<HTMLElement>('[data-chart-example]').forEach((el) => {
        if (el.getAttribute(MOUNTED_ATTR)) return;

        const id = el.getAttribute('data-chart-example') ?? '';
        const mod = registry[id];
        if (!mod) {
            el.setAttribute(MOUNTED_ATTR, 'true');
            console.warn(`[chart-examples] Unknown example: "${id}"`);
            return;
        }
        mount(el, <ChartPlayground code={mod.code} Component={mod.Component} />);
    });
}

function handleExampleMutations(mutations: MutationRecord[]) {
    for (const mutation of mutations) {
        const {target, addedNodes} = mutation;
        if (
            addedNodes.length &&
            target instanceof HTMLElement &&
            target.closest(`[${MOUNTED_ATTR}]`)
        ) {
            // Diplodoc opens large SVGs in its image gallery, including clicks on the legend.
            target
                .querySelectorAll<SVGSVGElement>('.gcharts-chart > svg:not([data-gallery])')
                .forEach((svg) => {
                    svg.dataset.gallery = 'false';
                });
        }

        mutation.removedNodes.forEach((node) => {
            if (!(node instanceof HTMLElement)) return;
            // Unmount the node itself if it was a playground container
            const ownRoot = mountedRoots.get(node);
            if (ownRoot) {
                ownRoot.unmount();
                mountedRoots.delete(node);
            }
            // Unmount any descendant playground containers
            node.querySelectorAll<HTMLElement>(`[${MOUNTED_ATTR}]`).forEach((child) => {
                const childRoot = mountedRoots.get(child);
                if (childRoot) {
                    childRoot.unmount();
                    mountedRoots.delete(child);
                }
            });
        });
    }
}

// Debounce re-mount calls from MutationObserver to avoid excessive querySelectorAll
// on rapid DOM changes (e.g. during future live-editing re-renders).
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleMountExamples() {
    if (debounceTimer !== null) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        debounceTimer = null;
        mountExamples();
    }, 50);
}

// Re-mount when Diplodoc replaces DOM nodes (e.g. on theme switch)
new MutationObserver((mutations) => {
    handleExampleMutations(mutations);
    scheduleMountExamples();
}).observe(document.body, {
    childList: true,
    subtree: true,
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountExamples);
} else {
    mountExamples();
}
