
// ==UserScript==
// @name         Anti-Auto-Play
// @namespace    SimLePro_01
// @version      1.0.0
// @description  Prevents unwanted automatic video and audio playback
// @author       SimLePro_01
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const VERSION = '1.0.0';

    let enabled = true;
    const originalAutoplay = new WeakMap();
    const processed = new WeakSet();

    // Check whether playback was initiated by the user
    function hasUserActivation() {
        return navigator.userActivation?.isActive === true;
    }

    // Remove autoplay from media elements
    function protectMedia(media) {
        if (!(media instanceof HTMLMediaElement)) return;

        if (!processed.has(media)) {
            originalAutoplay.set(media, media.hasAttribute('autoplay'));
            processed.add(media);
        }

        if (enabled && media.hasAttribute('autoplay')) {
            media.removeAttribute('autoplay');
        }

        if (enabled && !media.paused && !hasUserActivation()) {
            media.pause();
        }
    }

    // Scan the page
    function scan(root = document) {
        if (!enabled) return;

        if (root instanceof HTMLMediaElement) {
            protectMedia(root);
        }

        if (root.querySelectorAll) {
            root.querySelectorAll('video, audio').forEach(protectMedia);
        }
    }

    // Catch newly created media elements
    const observer = new MutationObserver(mutations => {
        if (!enabled) return;

        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        scan(node);
                    }
                });
            }

            if (
                mutation.type === 'attributes' &&
                mutation.target instanceof HTMLMediaElement
            ) {
                protectMedia(mutation.target);
            }
        }
    });

    function startObserver() {
        observer.observe(document, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['autoplay']
        });
    }

    // Stop playback when it starts without user activation
    document.addEventListener('play', event => {
        if (!enabled) return;

        const media = event.target;

        if (
            media instanceof HTMLMediaElement &&
            !hasUserActivation()
        ) {
            media.pause();
        }
    }, true);

    // Build control panel
    function createPanel() {
        if (!document.body || document.getElementById('aap-panel')) return;

        const panel = document.createElement('div');
        panel.id = 'aap-panel';

        Object.assign(panel.style, {
            position: 'fixed',
            top: '15px',
            right: '15px',
            zIndex: '2147483647',
            background: '#202124',
            color: '#fff',
            padding: '12px 15px',
            borderRadius: '12px',
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            boxShadow: '0 4px 15px #0005',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
        });

        const label = document.createElement('span');
        label.textContent = '🎬 Anti-Auto-Play';

        const button = document.createElement('button');

        Object.assign(button.style, {
            border: 'none',
            borderRadius: '7px',
            padding: '7px 10px',
            cursor: 'pointer',
            fontWeight: 'bold'
        });

        function updatePanel() {
            button.textContent = enabled ? 'ON' : 'OFF';
            button.style.background = enabled ? '#4caf50' : '#777';
            button.style.color = '#fff';
        }

        button.addEventListener('click', () => {
            enabled = !enabled;

            if (enabled) {
                scan();
                startObserver();
            } else {
                observer.disconnect();

                // Restore original autoplay attributes
                document.querySelectorAll('video, audio').forEach(media => {
                    if (originalAutoplay.get(media)) {
                        media.setAttribute('autoplay', '');
                    }
                });
            }

            updatePanel();
        });

        updatePanel();

        panel.append(label, button);
        document.body.appendChild(panel);
    }

    // Initialize
    function initialize() {
        scan();
        startObserver();
        createPanel();

        console.log(`[Anti-Auto-Play] v${VERSION} active`);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, {
            once: true
        });
    } else {
        initialize();
    }

})();
